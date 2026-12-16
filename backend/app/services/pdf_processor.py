import re
from dataclasses import dataclass
import fitz  # PyMuPDF


@dataclass
class TextChunk:
    """Represents a cleaned, page-aware text chunk extracted from a PDF."""

    chunk_index: int
    content: str
    page_number: int
    metadata: dict


def clean_extracted_text(raw_text: str) -> str:
    """Normalize whitespace and strip non-printable artifacts while preserving paragraph breaks."""
    if not raw_text:
        return ""
    text = raw_text.replace("\r\n", "\n").replace("\r", "\n")
    # Remove null bytes and control characters except newline/tab
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", text)
    # Collapse excessive spaces/tabs on a line
    text = re.sub(r"[ \t]+", " ", text)
    # Collapse 3+ consecutive newlines into 2
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def split_text_with_overlap(text: str, chunk_size: int, chunk_overlap: int) -> list[str]:
    """Split text into overlapping chunks, preferring paragraph or sentence boundaries."""
    if len(text) <= chunk_size:
        return [text] if text.strip() else []

    chunks: list[str] = []
    start = 0
    text_len = len(text)

    while start < text_len:
        end = min(start + chunk_size, text_len)
        if end < text_len:
            # Try to break at a paragraph, sentence, or word boundary
            window = text[start:end]
            split_pos = max(
                window.rfind("\n\n"),
                window.rfind(". "),
                window.rfind("? "),
                window.rfind("! "),
                window.rfind("\n"),
                window.rfind(" "),
            )
            if split_pos > chunk_size // 3:
                end = start + split_pos + 1

        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)

        if end >= text_len:
            break

        next_start = max(end - chunk_overlap, start + 1)
        start = next_start

    return chunks


def extract_and_chunk_pdf(
    pdf_bytes: bytes,
    filename: str,
    chunk_size: int = 1000,
    chunk_overlap: int = 200,
) -> list[TextChunk]:
    """Extract text from PDF bytes page-by-page and return structured overlapping chunks."""
    if not pdf_bytes:
        raise ValueError("Uploaded PDF file is empty.")

    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        raise ValueError(f"Unable to open PDF '{filename}': {exc}") from exc

    all_chunks: list[TextChunk] = []
    global_index = 0

    try:
        total_pages = len(doc)
        for page_idx in range(total_pages):
            page = doc[page_idx]
            page_number = page_idx + 1
            raw_text = page.get_text("text")
            cleaned = clean_extracted_text(raw_text)
            if not cleaned:
                continue

            page_chunks = split_text_with_overlap(cleaned, chunk_size, chunk_overlap)
            for part in page_chunks:
                all_chunks.append(
                    TextChunk(
                        chunk_index=global_index,
                        content=part,
                        page_number=page_number,
                        metadata={
                            "source": filename,
                            "page": page_number,
                            "total_pages": total_pages,
                            "char_count": len(part),
                        },
                    )
                )
                global_index += 1
    finally:
        doc.close()

    if not all_chunks:
        raise ValueError(
            f"No extractable text found in '{filename}'. "
            "If this is a scanned image-only PDF, please upload a text-selectable PDF."
        )

    return all_chunks
