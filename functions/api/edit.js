const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = 6 * 1024 * 1024;
const ALLOWED_STYLES = new Set(["modern", "minimalist", "luxury", "traditional indian", "scandinavian", "industrial", "contemporary", "japandi", "mediterranean", "bohemian", "modern farmhouse", "art deco"]);
const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
};

function jsonError(message, status = 400, code = "NOVA_REQUEST_ERROR") {
  return Response.json({ error: message, code }, {
    status,
    headers: { "Cache-Control": "no-store", ...SECURITY_HEADERS }
  });
}

function validJpeg(bytes) {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function getErrorText(error) {
  const parts = [
    error?.message,
    error?.cause?.message,
    error?.name,
    typeof error === "string" ? error : ""
  ].filter(Boolean);
  return parts.join(" | ").slice(0, 1200) || "Unknown Workers AI error";
}

function imageResponse(bytes) {
  return new Response(bytes, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
      ...SECURITY_HEADERS
    }
  });
}

export async function onRequestGet({ env }) {
  return Response.json({
    ok: true,
    service: "NOVA free photo editor",
    model: MODEL,
    aiBindingConfigured: Boolean(env.AI),
    note: "Uses the Cloudflare Workers AI binding. Free daily allocation and model availability limits apply."
  }, { headers: { "Cache-Control": "no-store", ...SECURITY_HEADERS } });
}

export async function onRequestPost({ request, env }) {
  const contentLength = request.headers.get("content-length");
  if (contentLength && (!/^\d+$/.test(contentLength) || Number(contentLength) > MAX_REQUEST_BYTES)) {
    return jsonError("The upload request is too large. Please use a JPG photo smaller than 5 MB.", 413, "REQUEST_TOO_LARGE");
  }
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data;")) {
    return jsonError("Please submit the photo using the NOVA upload form.", 415, "FORM_TYPE_UNSUPPORTED");
  }

  if (!env.AI || typeof env.AI.run !== "function") {
    return jsonError(
      "The Cloudflare Workers AI binding is missing. In Pages Settings → Bindings, add Workers AI with variable name AI, save, then redeploy.",
      503,
      "AI_BINDING_MISSING"
    );
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Could not read the upload. Please choose a JPG photo.", 400, "INVALID_FORM");
  }

  const file = form.get("image");
  if (!file || typeof file.arrayBuffer !== "function") {
    return jsonError("Please upload a photo first.", 400, "IMAGE_MISSING");
  }
  if (file.size === 0) {
    return jsonError("The selected photo is empty. Please choose another JPG.", 400, "IMAGE_EMPTY");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return jsonError("Please use an image smaller than 5 MB.", 413, "IMAGE_TOO_LARGE");
  }
  if (file.type !== "image/jpeg") {
    return jsonError("Please upload a JPG photo. NOVA prepares the image as JPG before sending it to the model.", 415, "IMAGE_TYPE_UNSUPPORTED");
  }

  let bytes;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return jsonError("NOVA could not read that photo. Please choose it again.", 400, "IMAGE_READ_FAILED");
  }
  if (!validJpeg(bytes)) {
    return jsonError("The uploaded file is not a valid JPG image.", 415, "INVALID_IMAGE_SIGNATURE");
  }

  const prompt = String(form.get("prompt") || "").trim();
  const roomType = String(form.get("roomType") || "interior").toLowerCase();
  const style = String(form.get("style") || "modern").trim().toLowerCase();

  if (!prompt || prompt.length > 500) {
    return jsonError("Describe the changes in 1–500 characters.", 400, "PROMPT_INVALID");
  }
  if (!["interior", "exterior"].includes(roomType)) {
    return jsonError("Choose interior or exterior.", 400, "ROOM_TYPE_INVALID");
  }
  if (!ALLOWED_STYLES.has(style)) {
    return jsonError("Choose one of the available design styles.", 400, "STYLE_INVALID");
  }

  // Enforce a shared per-IP limit before invoking the paid/quota-limited AI model.
  // Configure NOVA_RATE_LIMITER as a private Cloudflare Pages Service Binding.
  const clientIp = request.headers.get("CF-Connecting-IP");
  if (!env.NOVA_RATE_LIMITER || !clientIp) {
    return jsonError("NOVA's request-protection service is not configured yet. Please try again later.", 503, "RATE_LIMITER_UNAVAILABLE");
  }

  let limitResponse;
  try {
    limitResponse = await env.NOVA_RATE_LIMITER.fetch("https://nova-rate-limiter.internal/check", {
      method: "POST",
      headers: { "x-nova-client-ip": clientIp }
    });
  } catch (error) {
    console.error("NOVA_RATE_LIMITER_FAILURE", getErrorText(error));
    return jsonError("NOVA's request-protection service is temporarily unavailable. Please try again later.", 503, "RATE_LIMITER_UNAVAILABLE");
  }

  if (limitResponse.status === 429) {
    const retryAfter = limitResponse.headers.get("Retry-After") || "600";
    return new Response(JSON.stringify({
      error: "Too many image-edit requests from this network. Please wait before trying again.",
      code: "RATE_LIMITED"
    }), {
      status: 429,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": retryAfter,
        ...SECURITY_HEADERS
      }
    });
  }

  if (!limitResponse.ok) {
    console.error("NOVA_RATE_LIMITER_UNAVAILABLE", limitResponse.status);
    return jsonError("NOVA's request-protection service is temporarily unavailable. Please try again later.", 503, "RATE_LIMITER_UNAVAILABLE");
  }

  const designPrompt = [
    "Use the supplied reference photo as the starting image and edit it into a realistic home design concept.",
    "Preserve the same room or building, camera viewpoint, and major structural layout as much as possible.",
    `This is an ${roomType} design.`,
    `Desired style: ${style}.`,
    `Requested changes: ${prompt}`,
    "Make only the requested design changes. Produce a photorealistic architectural photograph, not a drawing, collage, or a completely different property."
  ].join(" ");

  try {
    // Cloudflare's FLUX.2 Klein binding requires multipart form data.
    // The input image must be no larger than 512x512 pixels.
    const modelForm = new FormData();
    modelForm.append("prompt", designPrompt);
    modelForm.append("input_image_0", new Blob([bytes], { type: "image/jpeg" }), "reference.jpg");
    modelForm.append("width", "1024");
    modelForm.append("height", "768");

    // Serializing FormData through Response supplies the multipart boundary.
    const serialized = new Response(modelForm);
    const contentType = serialized.headers.get("content-type");
    if (!serialized.body || !contentType?.includes("multipart/form-data")) {
      return jsonError("NOVA could not prepare the image request for Cloudflare.", 500, "MULTIPART_SERIALIZATION_FAILED");
    }

    const result = await env.AI.run(MODEL, {
      multipart: {
        body: serialized.body,
        contentType
      }
    });

    if (result && typeof result.image === "string") {
      const binary = atob(result.image);
      const output = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) output[i] = binary.charCodeAt(i);
      return imageResponse(output);
    }
    if (result instanceof Uint8Array || result instanceof ArrayBuffer) {
      return imageResponse(result);
    }
    if (result instanceof Response) {
      if (!result.ok) {
        const responseText = (await result.text()).slice(0, 500);
        console.error("NOVA model HTTP response:", result.status, responseText);
        return jsonError("Cloudflare's image model returned an HTTP error. Check the Pages Function logs for its status.", 502, "MODEL_HTTP_ERROR");
      }
      const responseHeaders = new Headers(result.headers);
      responseHeaders.set("Content-Type", result.headers.get("content-type") || "image/png");
      responseHeaders.set("Cache-Control", "no-store");
      for (const [name, value] of Object.entries(SECURITY_HEADERS)) responseHeaders.set(name, value);
      return new Response(result.body, { headers: responseHeaders });
    }

    console.error("NOVA unexpected model response:", Object.keys(result || {}));
    return jsonError("Cloudflare returned an unexpected image response. Check the Pages Function logs.", 502, "MODEL_RESPONSE_INVALID");
  } catch (error) {
    const detail = getErrorText(error);
    console.error("NOVA_IMAGE_EDIT_FAILURE", JSON.stringify({
      model: MODEL,
      errorName: error?.name || "Error",
      detail
    }));

    if (/3036|daily free allocation|used up.*neurons|quota|limit exceeded/i.test(detail)) {
      return jsonError("Cloudflare's daily free AI allowance has been reached. Please try after the daily reset. No upgrade or payment is needed.", 429, "DAILY_FREE_LIMIT");
    }
    if (/3040|capacity temporarily exceeded|out of capacity|overloaded|temporarily unavailable/i.test(detail)) {
      return jsonError("Cloudflare's AI service is temporarily busy. Please try again later.", 503, "MODEL_BUSY");
    }
    if (/model.*(not found|unavailable|deprecated)|no such model|unknown model/i.test(detail)) {
      return jsonError("Cloudflare could not find the configured image model. Check the model ID in the Pages Function logs.", 503, "MODEL_NOT_AVAILABLE");
    }

    // Keep a useful error code visible to the user while retaining the full
    // technical detail in Cloudflare's server-side Function logs.
    return jsonError(
      "Cloudflare Workers AI rejected or failed this request. Open Pages → Functions → Logs and look for NOVA_IMAGE_EDIT_FAILURE. No payment is required to troubleshoot it.",
      502,
      "WORKERS_AI_REQUEST_FAILED"
    );
  }
}
