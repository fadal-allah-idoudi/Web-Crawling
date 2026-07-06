import {useState } from "react";
import Search from "./screens/Search";
import Dashboard from "./screens/Dashboard";
import axios from "axios";

export default function App() {
  const [page, setPage] = useState("search");

  return page === "search"
    ? <Search onNavigate={setPage} />
    : <Dashboard onNavigate={setPage} />;
}