import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/router";
import { ArrowLeft, ChevronLeft, ChevronRight, ShieldAlert } from "lucide-react";

export default function ViewResponse() {
  const router = useRouter();
  const { group, test, attemptId } = router.query;

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchingResponses, setFetchingResponses] = useState(true);
  const [username, setUsername] = useState("");
  const [responses, setResponses] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [error, setError] = useState("");
  const [screenBlurred, setScreenBlurred] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      try {
        const storedUsername = localStorage.getItem("username");
        const isAuth = localStorage.getItem("isAuthenticated");
        const loginTime = localStorage.getItem("loginTime");

        if (!storedUsername || !isAuth || isAuth !== "true") {
          router.push("/login");
          return;
        }

        const sessionDuration = 24 * 60 * 60 * 1000;
        if (loginTime && Date.now() - parseInt(loginTime, 10) > sessionDuration) {
          localStorage.removeItem("username");
          localStorage.removeItem("isAuthenticated");
          localStorage.removeItem("loginTime");
          localStorage.removeItem("name");
          router.push("/login");
          return;
        }

        setUsername(storedUsername);
        setIsAuthenticated(true);
      } catch (err) {
        console.error("Auth check failed:", err);
        router.push("/login");
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  // Strict view-only protections: block copy, paste, right-click, selection, print, and screenshot keys
  useEffect(() => {
    const preventEvent = (e) => {
      e.preventDefault();
      return false;
    };

    const handleKeyDown = (e) => {
      const key = e.key ? e.key.toLowerCase() : "";
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;

      if (
        key === "printscreen" ||
        key === "f12" ||
        (isCtrlOrMeta && ["p", "s", "c", "a", "u", "x"].includes(key)) ||
        (isCtrlOrMeta && e.shiftKey && ["i", "j", "c", "s"].includes(key))
      ) {
        e.preventDefault();
        if (key === "printscreen" || (isCtrlOrMeta && e.shiftKey && key === "s")) {
          setScreenBlurred(true);
          setTimeout(() => setScreenBlurred(false), 1500);
        }
        return false;
      }
    };

    const handleKeyUp = (e) => {
      if (e.key === "PrintScreen") {
        setScreenBlurred(true);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText("").catch(() => {});
        }
        setTimeout(() => setScreenBlurred(false), 1500);
      }
    };

    document.addEventListener("copy", preventEvent);
    document.addEventListener("cut", preventEvent);
    document.addEventListener("paste", preventEvent);
    document.addEventListener("contextmenu", preventEvent);
    document.addEventListener("selectstart", preventEvent);
    document.addEventListener("dragstart", preventEvent);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);

    return () => {
      document.removeEventListener("copy", preventEvent);
      document.removeEventListener("cut", preventEvent);
      document.removeEventListener("paste", preventEvent);
      document.removeEventListener("contextmenu", preventEvent);
      document.removeEventListener("selectstart", preventEvent);
      document.removeEventListener("dragstart", preventEvent);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  useEffect(() => {
    if (!router.isReady || !username || !group || !test) return;

    const fetchResponses = async () => {
      try {
        setFetchingResponses(true);
        setError("");
        const attemptParam = attemptId
          ? `&attemptId=${encodeURIComponent(attemptId)}`
          : "";
        const res = await fetch(
          `/api/Response/get?username=${encodeURIComponent(username)}&group=${encodeURIComponent(group)}&test=${encodeURIComponent(test)}${attemptParam}`
        );
        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(data.message || "Failed to load response sheet.");
        }

        setResponses(Array.isArray(data.responses) ? data.responses : []);
        setCurrentIndex(0);
      } catch (err) {
        console.error("Error fetching response sheet:", err);
        setError(err.message || "Unable to load response sheet.");
      } finally {
        setFetchingResponses(false);
      }
    };

    fetchResponses();
  }, [router.isReady, username, group, test, attemptId]);

  const summary = useMemo(() => {
    const total = responses.length;
    const correct = responses.filter((r) => r.isCorrect === true).length;
    const percentage = total > 0 ? ((correct / total) * 100).toFixed(2) : "0.00";
    return { total, correct, percentage };
  }, [responses]);

  const getSelectedAnswerText = useCallback((selectedOption, item) => {
    if (!selectedOption) return null;
    if (
      typeof selectedOption === "string" &&
      selectedOption.length === 1 &&
      /[A-D]/i.test(selectedOption) &&
      Array.isArray(item?.options)
    ) {
      const idx = selectedOption.toUpperCase().charCodeAt(0) - 65;
      return item.options[idx] || selectedOption;
    }
    return selectedOption;
  }, []);

  const getCorrectAnswerText = useCallback((item) => {
    if (!item) return "N/A";
    if (
      typeof item.correctAnswer === "string" &&
      item.correctAnswer.length === 1 &&
      /[A-D]/i.test(item.correctAnswer) &&
      Array.isArray(item.options)
    ) {
      const idx = item.correctAnswer.toUpperCase().charCodeAt(0) - 65;
      return item.options[idx] || item.correctAnswer;
    }
    if (item.correctAnswer) return item.correctAnswer;
    if (item.correctOption && Array.isArray(item.options)) {
      const idx = item.correctOption.toUpperCase().charCodeAt(0) - 65;
      return item.options[idx] || item.correctOption;
    }
    return "N/A";
  }, []);

  const noSelectStyle = {
    WebkitTouchCallout: "none",
    WebkitUserSelect: "none",
    KhtmlUserSelect: "none",
    MozUserSelect: "none",
    msUserSelect: "none",
    userSelect: "none",
    WebkitUserDrag: "none",
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const currentItem = responses[currentIndex];
  const selectedText = currentItem
    ? getSelectedAnswerText(currentItem.selectedOption, currentItem)
    : null;
  const correctText = currentItem ? getCorrectAnswerText(currentItem) : "N/A";

  return (
    <div
      className="min-h-screen bg-gray-50 select-none"
      style={noSelectStyle}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <style jsx global>{`
        @media print {
          html,
          body {
            display: none !important;
          }
        }
      `}</style>

      {/* Top Navigation */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-gray-900">
              {test || "Response Sheet"}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500">
              {group ? `${group} • ` : ""}View-Only Mode (Download &amp; Print Disabled)
            </p>
          </div>

          <button
            onClick={() => router.push("/my-responses")}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-medium text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to My Responses</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {fetchingResponses ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <div className="w-8 h-8 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-600 text-sm">Loading response sheet...</p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
            <p className="text-red-600 font-medium mb-4">{error}</p>
            <button
              onClick={() => router.push("/my-responses")}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
            >
              Back to My Responses
            </button>
          </div>
        ) : responses.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-10 text-center">
            <p className="text-gray-700 font-medium mb-4">
              No saved responses found for this test.
            </p>
            <button
              onClick={() => router.push("/my-responses")}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
            >
              Back to My Responses
            </button>
          </div>
        ) : (
          <div className="relative">
            {/* Screen Protection Overlay */}
            {screenBlurred && (
              <div className="fixed inset-0 z-50 bg-gray-900/95 flex flex-col items-center justify-center text-white p-6 text-center">
                <ShieldAlert className="w-12 h-12 text-yellow-400 mb-3" />
                <p className="text-lg font-semibold">
                  Screenshots and printing are disabled on this page.
                </p>
              </div>
            )}

            {/* Score Summary Bar */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-medium text-gray-700">
                Question{" "}
                <span className="font-bold text-blue-600">{currentIndex + 1}</span>{" "}
                of <span className="font-bold">{responses.length}</span>
              </div>
              <div className="flex items-center gap-3 text-xs sm:text-sm">
                <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                  Marks: {summary.correct} / {summary.total}
                </span>
                <span
                  className={`px-3 py-1 rounded-full font-semibold border ${
                    parseFloat(summary.percentage) >= 40
                      ? "bg-green-50 text-green-700 border-green-200"
                      : "bg-red-50 text-red-700 border-red-200"
                  }`}
                >
                  {summary.percentage}%
                </span>
              </div>
            </div>

            {/* Single Question Card */}
            {currentItem && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 sm:p-6">
                <h2 className="font-semibold text-gray-900 text-base sm:text-lg mb-2">
                  Question {currentIndex + 1}:
                </h2>
                <p className="text-gray-800 mb-5 leading-relaxed whitespace-pre-line">
                  {currentItem.questionText}
                </p>

                <div className="space-y-3 mb-6">
                  {Array.isArray(currentItem.options) &&
                    currentItem.options.map((opt, optIdx) => {
                      const isSelected = selectedText === opt;
                      const isCorrect = correctText === opt;

                      let circleClass = "bg-gray-400";
                      let textClass = "text-gray-700";
                      let rowClass = "border-gray-200 bg-gray-50";

                      if (isSelected && isCorrect) {
                        circleClass = "bg-green-600";
                        textClass = "font-bold text-green-800";
                        rowClass = "border-green-300 bg-green-50";
                      } else if (isSelected && !isCorrect) {
                        circleClass = "bg-red-600";
                        textClass = "font-bold text-red-800";
                        rowClass = "border-red-300 bg-red-50";
                      } else if (!isSelected && isCorrect) {
                        circleClass = "bg-green-600";
                        textClass = "font-bold text-green-800";
                        rowClass = "border-green-300 bg-green-50/60";
                      }

                      return (
                        <div
                          key={optIdx}
                          className={`flex items-center gap-3 p-3 rounded-lg border ${rowClass}`}
                        >
                          <span
                            className={`w-6 h-6 flex-shrink-0 rounded-full flex items-center justify-center text-white text-xs font-bold ${circleClass}`}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span className={`text-sm sm:text-base ${textClass}`}>
                            {opt}
                          </span>
                        </div>
                      );
                    })}
                </div>

                <div className="pt-4 border-t border-gray-200 text-sm space-y-1.5">
                  <p>
                    <span className="font-semibold text-gray-700">Your Answer: </span>
                    <span
                      className={
                        selectedText
                          ? currentItem.isCorrect
                            ? "font-bold text-green-700"
                            : "font-bold text-red-700"
                          : "italic text-gray-500"
                      }
                    >
                      {selectedText || "Not Attempted"}
                    </span>
                  </p>
                  <p>
                    <span className="font-semibold text-gray-700">
                      Correct Answer:{" "}
                    </span>
                    <span className="font-bold text-green-700">{correctText}</span>
                  </p>
                </div>
              </div>
            )}

            {/* One-by-One Navigation Buttons */}
            <div className="flex items-center justify-between mt-6">
              <button
                onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
                disabled={currentIndex === 0}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-semibold text-sm"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <button
                onClick={() =>
                  setCurrentIndex((prev) =>
                    Math.min(prev + 1, responses.length - 1)
                  )
                }
                disabled={currentIndex === responses.length - 1}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-semibold text-sm"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
