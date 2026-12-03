// Catatan rapat disimpan sebagai HTML sederhana. Isi dari peserta lain disaring sebelum ditampilkan.

const ALLOWED_TAGS = new Set(["B", "STRONG", "I", "EM", "H1", "H2", "H3", "UL", "OL", "LI", "DIV", "P", "BR"]);

/// Hanya mempertahankan tag format dasar; semua atribut dibuang, tag lain diganti isi teksnya.
export function sanitizeNotesHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");

  const clean = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) return node.cloneNode();
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const element = node as Element;
    const children = Array.from(element.childNodes).map(clean).filter((child): child is Node => child !== null);
    if (!ALLOWED_TAGS.has(element.tagName)) {
      const fragment = document.createDocumentFragment();
      children.forEach((child) => fragment.appendChild(child));
      return fragment;
    }
    const copy = document.createElement(element.tagName.toLowerCase());
    children.forEach((child) => copy.appendChild(child));
    return copy;
  };

  const container = document.createElement("div");
  Array.from(doc.body.childNodes).forEach((child) => {
    const cleaned = clean(child);
    if (cleaned) container.appendChild(cleaned);
  });
  return container.innerHTML;
}

/// Mengubah catatan HTML menjadi teks Markdown sederhana untuk diunduh.
export function notesToMarkdown(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const lines: string[] = [];

  const inline = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const element = node as Element;
    const text = Array.from(element.childNodes).map(inline).join("");
    if (element.tagName === "B" || element.tagName === "STRONG") return `**${text}**`;
    if (element.tagName === "I" || element.tagName === "EM") return `*${text}*`;
    if (element.tagName === "BR") return "\n";
    return text;
  };

  const block = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.textContent?.trim()) lines.push(node.textContent.trim());
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as Element;
    const tag = element.tagName;
    if (tag === "H1" || tag === "H2" || tag === "H3") {
      lines.push(`${"#".repeat(Number(tag[1]))} ${inline(element).trim()}`);
    } else if (tag === "UL" || tag === "OL") {
      Array.from(element.children).forEach((item, index) => {
        lines.push(`${tag === "OL" ? `${index + 1}.` : "-"} ${inline(item).trim()}`);
      });
    } else if (tag === "DIV" || tag === "P") {
      const hasBlockChild = Array.from(element.children).some((child) => /^(H[1-3]|UL|OL|DIV|P)$/.test(child.tagName));
      if (hasBlockChild) Array.from(element.childNodes).forEach(block);
      else lines.push(inline(element).trim());
    } else {
      lines.push(inline(element).trim());
    }
  };

  Array.from(doc.body.childNodes).forEach(block);
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export const isNotesEmpty = (html: string) => html.replace(/<br\s*\/?>/gi, "").replace(/<[^>]*>/g, "").trim() === "";
