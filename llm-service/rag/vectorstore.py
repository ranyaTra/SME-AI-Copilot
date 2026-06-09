"""
RAG Vector Store
Uses ChromaDB (persistent, local) + Ollama embeddings (nomic-embed-text)
to provide retrieval-augmented context for the Sales and Marketing agents.

The knowledge base (services, case studies, FAQ, brand voice) is embedded once
and queried at runtime to ground agent responses in real agency data — preventing
hallucinated pricing, fake case studies, or off-brand messaging.
"""

import os
from pathlib import Path
from langchain_ollama import OllamaEmbeddings
from langchain_chroma import Chroma
from langchain_text_splitters import MarkdownTextSplitter
from langchain_core.documents import Document

# ─── Configuration ───
BASE_DIR = Path(__file__).parent
KB_DIR = BASE_DIR / "knowledge_base"
PERSIST_DIR = str(BASE_DIR / "chroma_db")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
EMBED_MODEL = os.getenv("EMBED_MODEL", "nomic-embed-text")
COLLECTION_NAME = "pixelcraft_kb"


class KnowledgeBase:
    """
    Wraps a Chroma vector store. Loads existing embeddings if present,
    otherwise builds them from the markdown knowledge base.
    """

    def __init__(self):
        self.embeddings = OllamaEmbeddings(
            model=EMBED_MODEL,
        )
        self.store = None
        self._load_or_build()

    def _load_or_build(self):
        """Load persisted Chroma DB, or build it from markdown files if empty."""
        self.store = Chroma(
            collection_name=COLLECTION_NAME,
            embedding_function=self.embeddings,
            persist_directory=PERSIST_DIR,
        )

        # If the collection is empty, ingest the knowledge base
        try:
            count = self.store._collection.count()
        except Exception:
            count = 0

        if count == 0:
            print("📚 Empty vector store — ingesting knowledge base...")
            self.ingest()
        else:
            print(f"✅ Vector store loaded ({count} chunks)")

    def ingest(self):
        """Read all markdown files, split into chunks, embed, and persist."""
        splitter = MarkdownTextSplitter(chunk_size=600, chunk_overlap=80)
        documents: list[Document] = []

        for md_file in KB_DIR.glob("*.md"):
            text = md_file.read_text(encoding="utf-8")
            chunks = splitter.split_text(text)
            for i, chunk in enumerate(chunks):
                documents.append(
                    Document(
                        page_content=chunk,
                        metadata={"source": md_file.stem, "chunk": i},
                    )
                )

        if documents:
            self.store.add_documents(documents)
            print(f"✅ Ingested {len(documents)} chunks from {KB_DIR}")

    def retrieve(self, query: str, k: int = 4) -> str:
        """
        Retrieve the top-k most relevant knowledge chunks for a query.
        Returns a single formatted context string ready to inject into a prompt.
        """
        if not self.store:
            return ""
        try:
            results = self.store.similarity_search(query, k=k)
            if not results:
                return ""
            context = "\n\n---\n\n".join(
                f"[{doc.metadata.get('source', 'kb')}]\n{doc.page_content}" for doc in results
            )
            return context
        except Exception as e:
            print(f"⚠️ RAG retrieval error: {e}")
            return ""


# ─── Singleton instance (built once at import) ───
_kb_instance = None


def get_kb() -> KnowledgeBase:
    """Lazy singleton accessor for the knowledge base."""
    global _kb_instance
    if _kb_instance is None:
        _kb_instance = KnowledgeBase()
    return _kb_instance
