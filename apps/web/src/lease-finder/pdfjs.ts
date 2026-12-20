import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// The worker is bundled with the app and served from our own origin.
GlobalWorkerOptions.workerSrc = workerSrc;

export { getDocument };
