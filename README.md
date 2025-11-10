# No-Code AI Workflow Builder

![Build Status](https://img.shields.io/badge/Build-Passing-green)
![License](https://img.shields.io/badge/License-MIT-blue)

A full-stack, containerized application that allows users to visually design, execute, and save complex AI workflows using a no-code, drag-and-drop interface.

This project was built to demonstrate a modern, end-to-end system integrating a React frontend, FastAPI backend, and multiple databases (PostgreSQL and ChromaDB) to handle a sophisticated RAG (Retrieval-Augmented Generation) pipeline.

## 🏛️ Architecture Overview

The entire application is orchestrated by Docker Compose, which manages four key services:
1.  **Frontend (React):** A React/React Flow UI for building the visual workflows.
2.  **Backend (FastAPI):** A Python-based API that orchestrates workflow execution, manages RAG, and connects to the databases.
3.  **PostgreSQL DB:** A persistent database for storing user-created workflows (graphs, names, etc.).
4.  **ChromaDB:** A vector database used to store embeddings and text chunks from uploaded documents for the RAG pipeline.

---
<img width="1374" height="846" alt="image" src="https://github.com/user-attachments/assets/63e2144f-3464-4f16-8235-f6bc334ae0e9" />


---

## ✨ Key Features

### Core Functionality
* **🧩 Visual Workflow Builder:** Drag-and-drop nodes (`User Query`, `KnowledgeBase`, `LLM Engine`, `Output`) onto a canvas.
* **🔗 Node-Based Connections:** Visually connect nodes to define the flow of data and logic.
* **🚀 Workflow Orchestration:** A "smart" run button (`/api/workflow/run`) that validates the graph and executes the AI pipeline in the correct order.
* **🧠 Dynamic RAG Pipeline:** Upload PDF documents directly via the `KnowledgeBase` node (`/api/knowledge/upload`) to create a searchable vector store instantly.
* **⚙️ Dynamic Configuration:** A context-aware side panel that shows unique configuration options for the selected node (e.g., "Upload PDF" for `KnowledgeBase`).

### Workflow Management
* **💾 Save Workflows:** Persist your completed workflow graphs to the PostgreSQL database (`/api/workflow/save`).
* **📂 Load Workflows:** Load previously saved workflows from a list (`/api/workflow/list`) to continue your work.
* **❌ Delete Workflows:** Remove old or unwanted workflows from the database (`/api/workflow/{workflow_id}`).
* **🖱️ Bonus UI Features:** Includes "Clear Canvas", "Undo/Redo", and "Delete Saved Workflow" for a polished user experience.

### Developer Experience
* **🐳 Fully Containerized:** The entire application (frontend, backend, and both databases) is defined in `docker-compose.yml` for a simple, one-command startup.
* **📚 API Documentation:** The FastAPI backend provides automatic, interactive API documentation (Swagger UI) at `/docs`.

## 💻 Tech Stack

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React | UI Framework |
| | React Flow | Visual canvas for node-based UI |
| | Tailwind CSS | Utility-first CSS styling |
| **Backend** | FastAPI (Python) | High-performance API framework |
| | SQLAlchemy | ORM for PostgreSQL |
| **Databases** | PostgreSQL | Persistent storage for user workflows |
| | ChromaDB | Vector store for RAG embeddings |
| **Data/AI** | PyMuPDF (fitz) | PDF text extraction |
| | Embedding Model | To create vectors from text chunks |
| | Generative LLM | To answer queries (e..g, You.com API) |
| **Deployment**| Docker & Docker Compose | Containerization & Orchestration |

## 🚀 Getting Started

### Prerequisites

You must have **Docker** and **Docker Compose** installed on your machine.
* [Install Docker Desktop](https://www.docker.com/products/docker-desktop/)

### Installation & Running

This project is fully containerized. To run it, you do not need to install Python, Node.js, or any databases manually.

1.  **Clone the repository:**
    ```sh
    git clone [https://github.com/your-username/your-project-repo.git](https://github.com/your-username/your-project-repo.git)
    cd your-project-repo
    ```

2.  **Build and start the containers:**
    From the root directory (where the `docker-compose.yml` file is), run:
    ```sh
    docker-compose up --build
    ```
    * `--build` ensures that it builds your custom `frontend` and `backend` images.
    * This command will also pull the `postgres` and `chromadb` images and start all four services in the correct order.

3.  **Access the application:**
    Once the containers are running, you can access the application:
    * **React Frontend:** `http://localhost:3000`
    * **FastAPI Backend (API Docs):** `http://localhost:8000/docs`

4.  **Stopping the application:**
    * To stop the services, press `Ctrl+C` in the terminal.
    * To remove the containers and network, run: `docker-compose down`

## 📖 How to Use

1.  **Build a Workflow:** Open `http://localhost:3000`. Drag nodes (like `User Query`, `LLM Engine`, `Output`) from the left panel onto the canvas.
2.  **Connect Nodes:** Click and drag from one node's handle to another to create a data-flow link.
3.  **Run a Simple Query:** Build a `User Query` -> `LLM Engine` -> `Output` flow. Type a question in the chat box and hit "Run".
4.  **Use the Knowledge Base (RAG):**
    * Add a `KnowledgeBase` node, e.g., `User Query` -> `KnowledgeBase` -> `LLM Engine` -> `Output`.
    * Click on the `KnowledgeBase` node. The right-hand panel will update.
    * Click "Upload PDF" and select a file. The backend will process and "embed" this file into ChromaDB.
    * Once complete, ask a question *about* the PDF. The workflow will automatically pull context from the document to answer your question.
5.  **Save/Load:**
    * Click the "Save" button to name and save your current workflow.
    * Click "Clear Canvas," then use the "Load" menu to select your saved workflow and restore it.

## 📡 API Endpoints

The FastAPI backend provides the following endpoints. You can test these at `http://localhost:8000/docs`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check to see if the backend is running. |
| `POST` | `/api/workflow/run` | Executes a given workflow graph and query. |
| `POST` | `/api/knowledge/upload` | Handles PDF file uploads, processes them, and stores embeddings. |
| `POST` | `/api/workflow/save` | Saves a workflow graph (nodes & edges) to PostgreSQL. |
| `GET` | `/api/workflow/list` | Returns a list of all saved workflows from PostgreSQL. |
| `GET` | `/api/workflow/{workflow_id}` | Retrieves a single workflow by its ID. |
| `DELETE`| `/api/workflow/{workflow_id}`| Deletes a workflow by its ID. |

## 🚧 Deployment Note

This application is fully functional and tested within its local Docker Compose environment. All features, including the end-to-end RAG pipeline and database persistence, are 100% complete and can be tested locally using the `docker-compose up` command.
