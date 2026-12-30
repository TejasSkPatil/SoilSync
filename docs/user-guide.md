# SoilSync User Manual

Welcome to **SoilSync**, an AI-assisted soil analysis and fertilizer recommendation platform designed for Indian farmers.

## 1. Starting a Soil Analysis

1. Open the **Home** page (`/`).
2. Choose **Upload Soil Report** (`/upload`) to upload a PDF, JPEG, or PNG lab report, **or** choose **Manual Soil Entry** (`/manual-entry`) to type your soil test values directly.
3. Review the extracted or entered values on **Verify Soil Parameters** (`/verify`). Missing parameters remain marked as unavailable (never replaced with zero).

## 2. Completing the Farming Questionnaire

1. On **Questionnaire** (`/questionnaire`), answer questions about your crop, growth stage, field area (acres or hectares), location (state/district/village), season, irrigation method, previous fertilizers, and organic manure.
2. Review all details on **Questionnaire Review** (`/questionnaire/review`) and click **Generate Recommendation**.

## 3. Viewing Results & Downloading PDFs

1. On **Results** (`/results`), review your recommendation status:
   - **Ready:** Shows nutrient requirements (`N`, `P2O5`, `K2O`), fertilizer product doses (switchable between **Per Acre**, **Per Hectare**, and **Field Total**), split application schedule, and farmer-friendly guidance.
   - **Needs Review / Incomplete / Unsupported:** Explains missing measurements or pending regional guideline review without inventing fertilizer doses.
2. Click **Download PDF** or **Preview PDF** to get a printable A4 copy, or **Print** to use your browser's print layout.

## 4. Saving, Searching & Comparing Reports

1. Click **Save Report**, enter a title (e.g., `"Kharif Maize — North Plot"`), review the browser-session notice, and confirm consent.
2. Open **My Reports** (`/history`) to search, filter (by crop, status, or favorites), sort, rename, favorite (`★`), or delete saved reports.
3. Select two reports in **My Reports** and click **Compare Selected (2)** (`/history/compare`) to compare compatible soil measurements side by side.
4. Open any saved report (`/history/:id`) and click **Create New Analysis From This Report** to start a fresh analysis prefilled with your farm details.

> **Important Privacy Note:** Saved reports are linked to your current browser via an HTTP-only session cookie. Clearing browser cookies or switching devices will prevent access to previously saved reports — download a PDF to keep a permanent personal copy.
