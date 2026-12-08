import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/router";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Eye,
  FileText,
  Layers,
} from "lucide-react";

const BANNER_THEMES = [
  "linear-gradient(115deg, #0f172a 0%, #1e293b 52%, #b45309 80%, #f97316 100%)",
  "linear-gradient(115deg, #0f172a 0%, #1e1b4b 52%, #4338ca 80%, #818cf8 100%)",
  "linear-gradient(115deg, #0f172a 0%, #0f292e 52%, #0f766e 80%, #14b8a6 100%)",
];

export default function MyResponses() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchingHistory, setFetchingHistory] = useState(true);
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    const checkAuth = () => {
      try {
        const storedUsername = localStorage.getItem("username");
        const isAuth = localStorage.getItem("isAuthenticated");
        const loginTime = localStorage.getItem("loginTime");
        const storedName = localStorage.getItem("name");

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
        setName(storedName || storedUsername);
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

  useEffect(() => {
    if (!username) return;

    const fetchHistory = async () => {
      try {
        setFetchingHistory(true);
        setError("");
        const res = await fetch(
          `/api/Response/history?username=${encodeURIComponent(username)}`
        );
        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(data.message || "Failed to load your responses.");
        }

        setHistory(data.history || []);
      } catch (err) {
        console.error("Error loading response history:", err);
        setError(err.message || "Unable to load responses. Please try again.");
      } finally {
        setFetchingHistory(false);
      }
    };

    fetchHistory();
  }, [username]);

  // Group individual attempts by (group, test) so each test clearly divides its attempts
  const groupedTests = useMemo(() => {
    const map = new Map();
    history.forEach((item) => {
      const key = `${item.group}|||${item.test}`;
      if (!map.has(key)) {
        map.set(key, {
          group: item.group,
          test: item.test,
          attempts: [],
        });
      }
      map.get(key).attempts.push(item);
    });
    return Array.from(map.values());
  }, [history]);

  const handleViewResponse = (group, test, attemptId) => {
    const attemptQuery = attemptId
      ? `&attemptId=${encodeURIComponent(attemptId)}`
      : "";
    router.push(
      `/view-response?group=${encodeURIComponent(group)}&test=${encodeURIComponent(test)}${attemptQuery}`
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-amber-50/30">
      {/* Top Navigation */}
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200/80 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="text-sm font-medium text-gray-600">
            My Responses (నా సమాధానాలు) &bull;{" "}
            <span className="font-semibold text-gray-900">{name}</span>
          </div>
          <button
            onClick={() => router.push("/dashboard")}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-full font-medium text-xs sm:text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9">
        {/* Hero Summary Header */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Completed Tests &amp; Attempts
          </h1>
        </div>

        {fetchingHistory ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <div className="w-8 h-8 border-4 border-gray-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-600 text-sm">Loading your response history...</p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center">
            <p className="text-red-600 font-medium mb-3">{error}</p>
            <button
              onClick={() => router.reload()}
              className="px-5 py-2 bg-slate-900 text-white rounded-full text-sm font-semibold hover:bg-slate-800"
            >
              Retry
            </button>
          </div>
        ) : groupedTests.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-gray-800 mb-1">
              No Responses Found Yet
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              Once you complete a test, your response details and answer sheet will appear here.
            </p>
            <button
              onClick={() => router.push("/dashboard")}
              className="px-6 py-2.5 bg-slate-900 text-white rounded-full text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              Go to Available Tests
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedTests.map((groupBlock, groupIdx) => {
              const bannerGradient = BANNER_THEMES[groupIdx % BANNER_THEMES.length];

              return (
                <div
                  key={`${groupBlock.group}-${groupBlock.test}`}
                  className="bg-white rounded-2xl shadow-md border border-slate-200/80 overflow-hidden"
                >
                  {/* Segregated Test Banner */}
                  <div
                    className="px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3"
                    style={{ background: bannerGradient }}
                  >
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-white/15 text-white/95 backdrop-blur-sm mb-1.5">
                        {groupBlock.group}
                      </span>
                      <h3 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                        {groupBlock.test}
                      </h3>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white text-slate-800 shadow-sm">
                      <Layers className="w-3.5 h-3.5 text-slate-600" />
                      <span>
                        {groupBlock.attempts.length}{" "}
                        {groupBlock.attempts.length === 1 ? "Attempt" : "Attempts"}
                      </span>
                    </span>
                  </div>

                  {/* Attempts Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                          <th className="py-3 px-4 sm:px-6 font-semibold w-14">#</th>
                          <th className="py-3 px-4 sm:px-6 font-semibold">Response</th>
                          <th className="py-3 px-4 sm:px-6 font-semibold">Marks Scored</th>
                          <th className="py-3 px-4 sm:px-6 font-semibold">%</th>
                          <th className="py-3 px-4 sm:px-6 font-semibold text-center">
                            Response Sheet
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {groupBlock.attempts.map((attempt, idx) => {
                          const pct = parseFloat(attempt.percentage || 0);
                          const isPass = pct >= 40;
                          const attemptNumber = groupBlock.attempts.length - idx;

                          return (
                            <tr
                              key={`${attempt.attemptId}-${idx}`}
                              className="hover:bg-slate-50/70 transition-colors"
                            >
                              <td className="py-4 px-4 sm:px-6">
                                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 font-bold text-xs">
                                  #{attemptNumber}
                                </span>
                              </td>

                              <td className="py-4 px-4 sm:px-6">
                                <div className="font-bold text-slate-900">
                                  Attempt {attemptNumber}
                                </div>
                                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3 mt-1">
                                  {attempt.submittedDate && (
                                    <span className="inline-flex items-center gap-1">
                                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                      <span>
                                        {attempt.submittedDate}
                                        {attempt.submittedTime
                                          ? ` • ${attempt.submittedTime}`
                                          : ""}
                                      </span>
                                    </span>
                                  )}
                                  {attempt.timeTaken && (
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                                      <span>{attempt.timeTaken}</span>
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="py-4 px-4 sm:px-6 font-bold text-slate-900 whitespace-nowrap">
                                {attempt.marksScored} / {attempt.totalQuestions}
                              </td>

                              <td className="py-4 px-4 sm:px-6 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                                    isPass
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-rose-50 text-rose-600"
                                  }`}
                                >
                                  {attempt.percentage}%
                                </span>
                              </td>

                              <td className="py-4 px-4 sm:px-6 text-center whitespace-nowrap">
                                <button
                                  onClick={() =>
                                    handleViewResponse(
                                      attempt.group,
                                      attempt.test,
                                      attempt.attemptId
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold rounded-full shadow-sm transition-all hover:shadow"
                                >
                                  <Eye className="w-4 h-4" />
                                  <span>View</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
