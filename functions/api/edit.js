const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function jsonError(message, status = 400) {
  return Response.json({ error: message }, { status });
}

function validSignature(bytes, type) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") {
    return bytes.length >= 8 &&
      bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 &&
      bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10;
  }
  return false;
}

export async function onRequestGet() {
  return Response.json({
    ok: true,
    service: "NOVA free photo editor",
    model: MODEL,
    note: "Image editing uses Cloudflare Workers AI free daily allocation."
  });
}

export async function onRequestPost({ request, env }) {
  if (!env.AI) return jsonError("The Cloudflare Workers AI binding named AI is not enabled for this Pages project.", 503);

  let form;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Could not read the upload. Please choose a JPG or PNG photo.");
  }

  const file = form.get("image");
  if (!file || typeof file.arrayBuffer !== "function") return jsonError("Please upload a photo first.");
  if (file.size > MAX_IMAGE_BYTES) return jsonError("Please use an image smaller than 5 MB.");
  if (!["image/jpeg", "image/png"].includes(file.type)) return jsonError("Only JPG and PNG photos are supported.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validSignature(bytes, file.type)) return jsonError("The uploaded file is not a valid JPG or PNG image.");

  const prompt = String(form.get("prompt") || "").trim();
  const roomType = String(form.get("roomType") || "interior").toLowerCase();
  const style = String(form.get("style") || "modern").trim().slice(0, 60);
  if (!prompt || prompt.length > 500) return jsonError("Describe the changes in 1–500 characters.");
  if (!["interior", "exterior"].includes(roomType)) return jsonError("Choose interior or exterior.");

  const designPrompt = [
    "Edit the supplied reference photo into a photorealistic home renovation concept.",
    "Use the supplied image as the primary visual reference, preserving its subject and viewpoint.",
    `View: ${roomType}.`,
    `Design style: ${style}.`,
    `Requested changes: ${prompt}`,
    "Keep the existing room or building recognizable and preserve major structural features where possible."
  ].join(" ");

  try {
    // FLUX.2 [klein] accepts image references through multipart form data.
    // The browser resizes uploaded photos to a maximum 512px edge first.
    const modelForm = new FormData();
    modelForm.append("prompt", designPrompt);
    modelForm.append("input_image_0", new Blob([bytes], { type: file.type }), file.name || "reference.jpg");
    modelForm.append("width", "1024");
    modelForm.append("height", "768");

    const serialized = new Response(modelForm);
    const result = await env.AI.run(MODEL, {
      multipart: {
        body: serialized.body,
        contentType: serialized.headers.get("content-type")
      }
    });

    if (result && typeof result.image === "string") {
      const binary = atob(result.image);
      const output = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) output[i] = binary.charCodeAt(i);
      return new Response(output, {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff"
        }
      });
    }

    return jsonError("Cloudflare returned an unexpected image response. Please try again.", 502);
  } catch (error) {
    const detail = String(error?.message || "");
    console.error("NOVA image edit error:", detail || "Unknown error");

    if (/3036|daily free allocation|used up.*neurons/i.test(detail)) {
      return jsonError("NOVA has reached Cloudflare's daily free AI allowance. Please try after the daily reset. No upgrade or payment is needed.", 429);
    }
    if (/3040|capacity temporarily exceeded|out of capacity/i.test(detail)) {
      return jsonError("Cloudflare's AI service is temporarily at capacity. Please try again later.", 503);
    }
    return jsonError("NOVA could not complete the image edit. Please retry later. If it continues, check the Cloudflare Pages Function logs for the technical error. No payment is required to troubleshoot it.", 503);
  }
}
