import "dotenv/config";
import { supabase } from "../_lib/supabase.js";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPlaiceholder } from "plaiceholder";

import { yurts } from "../data/yurts.js";
import { experiences } from "../data/experiences.js";

const contentTypes = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

async function uploadImages({
  items,
  table,
  bucket,
  matchColumn,
  getFilename,
}) {
  for (const [index, item] of items.entries()) {
    const filename = getFilename(item, index);

    const localPath = path.join(
      process.cwd(),
      "public",
      table === "yurts" ? "yurts" : "experiences",
      filename,
    );

    console.log(`Reading: ${localPath}`);

    const extension = path.extname(filename).toLowerCase();
    const contentType = contentTypes[extension];

    if (!contentType) {
      console.error(`Unsupported image type: ${filename}`);
      continue;
    }

    let buffer;

    try {
      buffer = await readFile(localPath);
    } catch (error) {
      console.error(`Cannot read ${localPath}:`, error.message);
      continue;
    }

    // Generate blurred placeholder
    let blurDataURL;

    try {
      const { base64 } = await getPlaiceholder(buffer, {
        size: 10,
      });

      blurDataURL = base64;
    } catch (error) {
      console.error(
        `Placeholder generation failed for ${filename}:`,
        error.message,
      );
      continue;
    }

    // Upload original image to Supabase
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filename, buffer, {
        contentType,
        upsert: true,
      });

    if (uploadError) {
      console.error(`Upload failed for ${filename}:`, uploadError.message);
      continue;
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(filename);

    // Save image URL and placeholder in database
    const { data: updated, error: updateError } = await supabase
      .from(table)
      .update({
        image: data.publicUrl,
        image_blur: blurDataURL,
      })
      .eq(matchColumn, item[matchColumn])
      .select(matchColumn);

    if (updateError) {
      console.error(
        `Database update failed for ${filename}:`,
        updateError.message,
      );
      continue;
    }

    if (!updated?.length) {
      console.warn(`No matching row for ${item[matchColumn]} in ${table}`);
      continue;
    }

    console.log(`Successfully uploaded ${table}: ${filename}`);
  }
}

async function main() {
  console.log("Uploading yurt images...");

  await uploadImages({
    items: yurts,
    table: "yurts",
    bucket: "yurts",
    matchColumn: "slug",
    getFilename: (yurt, index) => `${index + 1}.png`,
  });

  console.log("Uploading experience images...");

  await uploadImages({
    items: experiences,
    table: "experiences",
    bucket: "experiences",
    matchColumn: "id",
    getFilename: (experience) => path.basename(experience.image),
  });

  console.log("Image upload process finished.");
}

main().catch((error) => {
  console.error("Upload process failed:", error);
  process.exitCode = 1;
});
