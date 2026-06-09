"""
Standalone RAG ingestion script.
Run once to (re)build the vector store from the knowledge base:

    python -m rag.ingest

Useful when you update the markdown files in knowledge_base/.
"""

import shutil
from pathlib import Path
from rag.vectorstore import KnowledgeBase, PERSIST_DIR


def main():
    # Wipe existing DB for a clean rebuild
    persist_path = Path(PERSIST_DIR)
    if persist_path.exists():
        shutil.rmtree(persist_path)
        print(f"🗑️  Removed existing vector store at {PERSIST_DIR}")

    kb = KnowledgeBase()  # __init__ triggers ingest on empty store
    print("🎉 Knowledge base ingestion complete.")


if __name__ == "__main__":
    main()
