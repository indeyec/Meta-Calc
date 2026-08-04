import { initApp } from "./ui/app";
import { initGeoAioChecklistPage } from "./ui/geo-aio-checklist-page";
import { initChecklistPage } from "./ui/checklist-page";
import { initClusterMetaPage } from "./ui/cluster-meta-page";
import { initClusterMetaReportPage } from "./ui/cluster-meta-report-page";
import { initInternalLinksPage } from "./ui/internal-links-page";
import { initQueryClusteringPage } from "./ui/query-clustering-page";
import { initSeoPipelinePage } from "./ui/seo-pipeline-page";
import { initSiteAuditPage } from "./ui/site-audit-page";
import { initReportPage } from "./ui/report-page";
import { initWordstatMinusovkaPage } from "./ui/wordstat-minusovka-page";

const root = document.getElementById("app");

if (!root) {
  throw new Error("Root element #app not found");
}

const pathname = window.location.pathname.replace(/\/+$/, "") || "/";

const routes: Record<string, (container: HTMLElement) => void> = {
  "/": initApp,
  "/site-audit": initSiteAuditPage,
  "/cluster-meta": initClusterMetaPage,
  "/checklist": initChecklistPage,
  "/geo-aio-checklist": initGeoAioChecklistPage,
  "/cluster-meta-report": initClusterMetaReportPage,
  "/query-clustering": initQueryClusteringPage,
  "/wordstat-minusovka": initWordstatMinusovkaPage,
  "/seo-pipeline": initSeoPipelinePage,
  "/internal-links": initInternalLinksPage,
  "/report": initReportPage,
};

const initPage = routes[pathname] ?? initApp;
initPage(root);
