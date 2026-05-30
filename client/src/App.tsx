import { Routes, Route, Link } from "react-router-dom";
import {
  SignedIn,
  SignedOut,
  SignInButton,
  UserButton,
} from "@clerk/clerk-react";
import Dashboard from "./pages/Dashboard";
import Goals from "./pages/Goals";

function App() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="text-xl font-bold text-indigo-600">
            Spending Tracker
          </Link>

          <SignedIn>
            <div className="flex items-center gap-6">
              <Link to="/" className="text-gray-600 hover:text-gray-900">
                Dashboard
              </Link>
              <Link to="/goals" className="text-gray-600 hover:text-gray-900">
                Goals
              </Link>
              <UserButton />
            </div>
          </SignedIn>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        <SignedOut>
          <div className="text-center py-20">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Spending Tracker
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              Track your spending and hit your monthly goals.
            </p>
            <SignInButton mode="modal">
              <button className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition">
                Get Started
              </button>
            </SignInButton>
          </div>
        </SignedOut>

        <SignedIn>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/goals" element={<Goals />} />
          </Routes>
        </SignedIn>
      </main>
    </div>
  );
}

export default App;
