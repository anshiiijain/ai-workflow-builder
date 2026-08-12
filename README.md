# AI Workflow Builder

A multi-tenant workflow automation platform for building and executing AI-powered workflows with configurable steps, human-in-the-loop approvals, webhooks, role-based access control, quotas, and real-time execution progress.

## Overview

AI Workflow Builder allows users to create workflows composed of different execution steps and run them manually or through webhooks.

A workflow can contain steps such as:

- LLM calls
- HTTP requests
- Conditional branches
- Human approval gates
- Notifications

Each workflow run is persisted and its step-by-step progress is streamed to the frontend in real time.

The application is designed around organizations, with role-based permissions and cross-organization isolation.

---

## Features

### Workflow Builder

- Create and edit workflows
- Add and configure workflow steps
- Order steps within a workflow
- View workflow execution history

### Workflow Steps

Supported step types include:

- **LLM Call** — process a prompt and return structured output
- **HTTP Request** — call an external HTTP API
- **Conditional Branch** — evaluate workflow output and make a decision
- **Approval Gate** — pause execution until a human approves the step
- **Notify** — record/send workflow notifications

Example workflow:

```text
LLM Call
    ↓
HTTP Request
    ↓
Conditional Branch
    ↓
Approval Gate
    ↓
Notification