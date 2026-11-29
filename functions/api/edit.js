const MODEL = "@cf/runwayml/stable-diffusion-v1-5-img2img";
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
  return Response.json({ ok: true, service: "NOVA free photo editor", model: MODEL });
}

export async function onRequestPost({ request, env }) {
  if (!env.AI) return jsonError("The Cloudflare Workers AI binding is not enabled for this Pages project.", 503);

  let form;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Could not read the upload. Please choose a JPG or PNG photo.");
  }

  const file = form.get("image");
  if (!file || typeof file.arrayBuffer !== "function") {
    return jsonError("Please upload a photo first.");
  }
  if (file.size > MAX_IMAGE_BYTES) return jsonError("Please use an image smaller than 5 MB.");
  if (!["image/jpeg", "image/png"].includes(file.type)) {
    return jsonError("Only JPG and PNG photos are supported.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validSignature(bytes, file.type)) return jsonError("The uploaded file is not a valid JPG or PNG image.");

  const prompt = String(form.get("prompt") || "").trim();
  const roomType = String(form.get("roomType") || "interior").toLowerCase();
  const style = String(form.get("style") || "modern").trim().slice(0, 60);

  if (!prompt || prompt.length > 500) return jsonError("Describe the changes in 1–500 characters.");
  if (!["interior", "exterior"].includes(roomType)) return jsonError("Choose interior or exterior.");

  const designPrompt = [
    "Photorealistic home renovation concept based on the uploaded reference photo.",
    `View: ${roomType}.`,
    `Style: ${style}.`,
    `Requested changes: ${prompt}`,
    "Keep the same building or room identity, camera viewpoint, and major layout where possible.",
    "Make the result look like a believable architectural photograph, not a drawing or a collage."
  ].join(" ");

  try {
    const result = await env.AI.run(MODEL, {
      prompt: designPrompt,
      image: Array.from(bytes),
      num_steps: 20,
      strength: 0.65,
      guidance: 7.5
    });

    if (result instanceof ReadableStream) {
      return new Response(result, {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff"
        }
      });
    }
    if (result instanceof Uint8Array || result instanceof ArrayBuffer) {
      return new Response(result, {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff"
        }
      });
    }
    return jsonError("The AI model returned an unexpected result. Please try again.", 502);
  } catch (error) {
    console.error("NOVA image edit error:", error?.message || "Unknown error");
    return jsonError("The free AI model is busy or temporarily unavailable. Please try again later.", 503);
  }
}
