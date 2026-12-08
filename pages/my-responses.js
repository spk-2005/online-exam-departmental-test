import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { ArrowLeft, ClipboardList, Eye, FileText } from "lucide-react";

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

  const handleViewResponse = (group, test) => {
    router.push(
      `/view-response?group=${encodeURIComponent(group)}&test=${encodeURIComponent(test)}`
    );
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                My Responses
              </h1>
              <p className="text-xs sm:text-sm text-gray-500">
                నా సమాధానాలు &bull; {name}
              </p>
            </div>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-medium text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50/70 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                Completed Test Responses
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Click &quot;View&quot; to inspect your question-by-question response sheet.
              </p>
            </div>
            {!fetchingHistory && history.length > 0 && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                Total Tests: {history.length}
              </span>
            )}
          </div>

          {fetchingHistory ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-gray-600 text-sm">Loading your response history...</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-red-600 font-medium mb-3">{error}</p>
              <button
                onClick={() => router.reload()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
              >
                Retry
              </button>
            </div>
          ) : history.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-gray-800 mb-1">
                No Responses Found Yet
              </h3>
              <p className="text-sm text-gray-500 mb-5">
                Once you complete a test, your response details and answer sheet will appear here.
              </p>
              <button
                onClick={() => router.push("/dashboard")}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
              >
                Go to Available Tests
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-100 text-gray-700 text-xs sm:text-sm uppercase tracking-wider border-b border-gray-200">
                    <th className="py-3.5 px-4 sm:px-6 font-semibold">Response</th>
                    <th className="py-3.5 px-4 sm:px-6 font-semibold">Marks Scored</th>
                    <th className="py-3.5 px-4 sm:px-6 font-semibold">%</th>
                    <th className="py-3.5 px-4 sm:px-6 font-semibold text-center">
                      Response Sheet
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 text-sm">
                  {history.map((item, idx) => {
                    const pct = parseFloat(item.percentage || 0);
                    const isPass = pct >= 40;

                    return (
                      <tr
                        key={`${item.group}-${item.test}-${idx}`}
                        className="hover:bg-blue-50/40 transition-colors"
                      >
                        <td className="py-4 px-4 sm:px-6">
                          <div className="flex items-start gap-3">
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex-shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <div>
                              <div className="font-semibold text-gray-900">
                                {item.test}
                              </div>
                              <div className="text-xs text-gray-500 mt-0.5 flex flex-wrap items-center gap-2">
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded font-medium">
                                  {item.group}
                                </span>
                                {item.submittedDate && (
                                  <span>
                                    {item.submittedDate}
                                    {item.submittedTime ? ` • ${item.submittedTime}` : ""}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 sm:px-6 font-semibold text-gray-800 whitespace-nowrap">
                          {item.marksScored} / {item.totalQuestions}
                        </td>
                        <td className="py-4 px-4 sm:px-6 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                              isPass
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {item.percentage}%
                          </span>
                        </td>
                        <td className="py-4 px-4 sm:px-6 text-center whitespace-nowrap">
                          <button
                            onClick={() => handleViewResponse(item.group, item.test)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-sm transition-all"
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
          )}
        </div>
      </main>
    </div>
  );
}
