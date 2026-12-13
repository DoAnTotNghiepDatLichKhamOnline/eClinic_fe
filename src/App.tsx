import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ActiveHubProvider } from "@/shared/context/ActiveHubContext";
import { LanguageProvider } from "@/shared/context/LanguageContext";
import { AuthProvider } from "@/shared/context/AuthContext";
import { AppRouter } from "@/routes";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5, // 5 phút
      // Revisits render from cache and refetch in the background; in memory only, cleared on login and logout.
      gcTime: 1000 * 60 * 30,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <ActiveHubProvider>
            <AppRouter />
          </ActiveHubProvider>
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
