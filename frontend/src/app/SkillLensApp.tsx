
import { useEffect, useRef, useState } from "react";

import AppLayout from "./AppLayout";
import HomePage from "./HomePage";
import UploadPage from "./UploadPage";
import AnalysisDashboard from "./AnalysisDashboard";
import ZeroStateDashboard from "./ZeroStateDashboard";

type Page = "home" | "input" | "dashboard";

const API_BASE = "http://127.0.0.1:8000/api/v1";

const BROWSER_ID_KEY = "skilllens_browser_id";
const LAST_ANALYSIS_KEY = "skilllens_last_analysis";

export default function SkillLensApp() {
  const [page, setPage] = useState<Page>("home");

  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [resumeFilename, setResumeFilename] = useState<string | null>(null);

  // Prevent automatic restoration from overriding a page the user has selected.
  const userNavigatedRef = useRef(false);

  // Restore the most recently saved analysis when the app loads.
  useEffect(() => {
    let active = true;

    const restoreAnalysis = async () => {
      try {
        const savedAnalysis = sessionStorage.getItem(LAST_ANALYSIS_KEY);
        const browserId = localStorage.getItem(BROWSER_ID_KEY);

        if (!savedAnalysis || !browserId) {
          return;
        }

        const parsed = JSON.parse(savedAnalysis);
        const analysisId = parsed?.id;

        if (!analysisId) {
          sessionStorage.removeItem(LAST_ANALYSIS_KEY);
          return;
        }

        const response = await fetch(
          `${API_BASE}/analyses/${encodeURIComponent(analysisId)}?browser_id=${encodeURIComponent(browserId)}`
        );

        if (!active || userNavigatedRef.current) {
          return;
        }

        if (response.status === 404) {
          // The saved analysis no longer exists or does not belong to this browser.
          sessionStorage.removeItem(LAST_ANALYSIS_KEY);
          return;
        }

        if (!response.ok) {
          // Keep the saved ID if the server is temporarily unavailable.
          console.error("Could not restore analysis:", response.status);
          return;
        }

        const body = await response.json();

        if (!active || userNavigatedRef.current) {
          return;
        }

        if (body?.data) {
          setAnalysisResult(body.data);
          setResumeFilename(null);
          setPage("dashboard");
        }
      } catch (error) {
        // Do not delete the saved analysis ID for temporary network errors.
        console.error("Error restoring saved analysis:", error);
      }
    };

    restoreAnalysis();

    return () => {
      active = false;
    };
  }, []);

  const navigate = (nextPage: Page) => {
    userNavigatedRef.current = true;
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAnalysisComplete = (
    result: any,
    filename?: string
  ) => {
    setAnalysisResult(result);
    setResumeFilename(filename ?? null);
    navigate("dashboard");
  };

  const startNewAnalysis = () => {
    userNavigatedRef.current = true;

    setAnalysisResult(null);
    setResumeFilename(null);

    // Remove the previous analysis pointer when starting a new analysis.
    sessionStorage.removeItem(LAST_ANALYSIS_KEY);

    navigate("input");
  };

  return (
    <AppLayout
      currentPage={page}
      onNavigate={navigate}
      onNewAnalysis={startNewAnalysis}
    >
      {page === "home" && (
        <HomePage
  onNavigate={navigate}
  onGetStarted={() => navigate("input")}
/>
      )}

      {page === "input" && (
        <UploadPage
          onAnalysisComplete={handleAnalysisComplete}
        />
      )}

      {page === "dashboard" && (
        analysisResult ? (
          <AnalysisDashboard
            result={analysisResult}
            resumeFilename={resumeFilename}
            onNewAnalysis={startNewAnalysis}
            onAllRecordsDeleted={() => {
              sessionStorage.removeItem(LAST_ANALYSIS_KEY);
              setAnalysisResult(null);
              setResumeFilename(null);
              navigate("dashboard");
            }}
          />
        ) : (
          <ZeroStateDashboard
            onNewAnalysis={startNewAnalysis}
            onUpload={() => navigate("input")}
          />
        )
      )}
    </AppLayout>
  );
}
