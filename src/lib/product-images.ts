import { v2 as cloudinary } from "cloudinary";
import { imageType, proofMaxBytes } from "./proof";

export function hasCloudinary() {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

export function productImageUrl(value: string) {
  if (/^\/images\/[a-z0-9/_-]+\.(webp|png|jpg|jpeg|avif)$/i.test(value)) return true;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  try {
    const url = new URL(value);
    return Boolean(cloud && url.protocol === "https:" && url.hostname === "res.cloudinary.com" && !url.port &&
      !url.username && !url.password && url.pathname.startsWith("/" + cloud + "/image/upload/"));
  } catch { return false; }
}

export async function uploadProductImage(file: File) {
  if (!hasCloudinary()) throw new Error("Cloudinary is not configured.");
  if (!file.size || file.size > proofMaxBytes) throw new Error("Choose an image of 1.5 MB or smaller.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type || type !== file.type) throw new Error("Choose a JPEG, PNG or WebP image.");
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET, secure: true,
  });
  try {
    const result = await cloudinary.uploader.upload("data:" + type + ";base64," + bytes.toString("base64"), {
      folder: "raw-note/products", resource_type: "image", format: "webp",
      transformation: [{ width: 1800, height: 1800, crop: "limit", quality: "auto" }],
      overwrite: false, allowed_formats: ["jpg", "jpeg", "png", "webp"],
    });
    if (!productImageUrl(result.secure_url)) throw new Error("Unexpected image URL.");
    return result.secure_url;
  } catch { throw new Error("Cloudinary could not save this image."); }
}

