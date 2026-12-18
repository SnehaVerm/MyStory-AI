import { jsPDF } from "jspdf";
import { getPrivatePageImage } from "../services/storyService.js";

async function imageFor(id, page) {
  let url;
  try {
    const file =
      page.isPersonalized && page.imagePublicId
        ? await getPrivatePageImage(id, page.pageNumber)
        : await fetch(page.imageUrl, {
            signal: AbortSignal.timeout(30000),
          }).then((r) => {
            if (!r.ok) throw Error();
            return r.blob();
          });
    if (!file.type.startsWith("image/")) return null;
    url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch {
    return null;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}
function lines(ctx, text) {
  const out = [];
  for (const para of String(text || "").split("\n")) {
    let line = "";
    for (const token of para.split(/(\s+)/)) {
      if (ctx.measureText(line + token).width > 485 && line) {
        out.push(line.trimEnd());
        line = "";
      }
      if (ctx.measureText(token).width > 485) {
        const glyphs = Intl.Segmenter
          ? Array.from(new Intl.Segmenter().segment(token), (x) => x.segment)
          : Array.from(token);
        for (const char of glyphs) {
          if (ctx.measureText(line + char).width > 485) {
            out.push(line);
            line = "";
          }
          line += char;
        }
      } else line += token;
    }
    out.push(line);
  }
  return out;
}
export async function exportBook(id, story) {
  await document.fonts.ready;
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: [900, 600],
    compress: true,
  });
  const canvas = document.createElement("canvas");
  canvas.width = 1800;
  canvas.height = 1200;
  const c = canvas.getContext("2d");
  c.scale(1.5, 1.5);
  let missing = 0,
    number = 0;
  for (const [index, p] of story.pages.entries()) {
    const image = await imageFor(id, p);
    if (!image) missing++;
    const title = "italic 35px Georgia,serif",
      body = "23px Georgia,serif";
    c.font = title;
    const rows = lines(c, p.title).map((t) => [t, true]);
    c.font = body;
    rows.push(...lines(c, p.content).map((t) => [t, false]));
    let continuation = false;
    while (rows.length) {
      c.fillStyle = "#21132d";
      c.fillRect(0, 0, 1200, 800);
      c.fillStyle = "#fff9ef";
      c.fillRect(15, 15, 582, 770);
      c.strokeStyle = "#bf8b40";
      c.lineWidth = 1.5;
      c.strokeRect(28, 28, 556, 744);
      c.textAlign = "center";
      c.fillStyle = "#885415";
      c.font = "bold 16px Georgia";
      c.fillText(
        "✦   CHAPTER " +
          (index + 1) +
          (continuation ? "  ·  continued" : "") +
          "   ✦",
        306,
        78,
      );
      c.fillStyle = "#361f39";
      let y = 139;
      while (rows.length && y < 714) {
        const [t, heading] = rows.shift();
        c.font = heading ? title : body;
        c.textAlign = heading ? "center" : "left";
        c.fillText(t, heading ? 306 : 64, y, 485);
        y += heading ? 49 : 37;
      }
      c.textAlign = "center";
      c.font = "16px Georgia";
      c.fillStyle = "#7b5628";
      c.fillText(story.title + "   ·   " + ++number, 306, 750, 478);
      if (image) {
        const scale = Math.min(578 / image.width, 766 / image.height);
        const w = image.width * scale,
          h = image.height * scale;
        c.drawImage(image, 895 - w / 2, 400 - h / 2, w, h);
      } else {
        c.font = "52px Georgia";
        c.fillStyle = "#e9c98c";
        c.fillText("☽  ✧", 895, 403);
        c.font = "italic 26px Georgia";
        c.fillText(story.title, 895, 464, 493);
      }
      c.strokeRect(606, 16, 578, 768);
      if (number > 1) pdf.addPage();
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, 900, 600);
      continuation = true;
    }
  }
  pdf.save(
    "MyStory-" +
      String(story.title || "Book")
        .replace(/[^\p{L}\p{N} -]/gu, "")
        .slice(0, 65) +
      ".pdf",
  );
  return missing;
}
