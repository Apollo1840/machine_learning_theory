# Retrieval

The task of retrieval is to return the most relevant and useful documents/items from a massive collection based primarily on a user's query, context, and current intent.

Unlike recommendation, retrieval is usually driven by an explicit query; recommendation can additionally rely on longer-term user preferences and implicit behavior.

## Document Retrieval (Search Engines)

Given a search query like "best deep learning books", the system retrieves relevant books or articles from a large database (e.g., Google Search, Wikipedia search).

## Passage Retrieval (Open-Domain QA)

In open-domain question answering (e.g., GPT-powered chatbots), the model retrieves relevant passages before answering the question.
Example: "Who invented transformers in deep learning?" → Retrieve a passage discussing Vaswani et al. (2017).

## Image Retrieval

Given an image, retrieve similar images from a large dataset (e.g., Google Reverse Image Search).

## Dense Retrieval (Embedding-based)

Uses vector embeddings to find semantically similar documents instead of just keyword matching.
Example: FAISS (Facebook AI Similarity Search) retrieves similar embeddings efficiently.
