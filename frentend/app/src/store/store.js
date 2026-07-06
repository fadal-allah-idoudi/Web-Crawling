import { configureStore, createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

export const runCrawl = createAsyncThunk("search/runCrawl", async ({ city, category }) => {
  const res = await axios.post("http://localhost:3001/ai/crawl", { city, category });
  return res.data.results || [];
});
 // store.js
export const runCrawlDetails = createAsyncThunk("search/runCrawlDetails", async ({ results }) => {
  const res = await axios.post("http://localhost:3001/ai/more-details", { results });
  return res.data.results || [];
});
const searchSlice = createSlice({
  name: "search",
  initialState: { results: [], status: "idle" },
  reducers: {
    clearResults: (state) => { state.results = []; state.status = "idle"; },
  },
  extraReducers: (builder) => {
  builder
    .addCase(runCrawl.pending,   (state) => { state.status = "loading"; })
    .addCase(runCrawl.fulfilled, (state, action) => { state.results = action.payload; state.status = "done"; })
    .addCase(runCrawl.rejected,  (state) => { state.status = "error"; })
    .addCase(runCrawlDetails.pending,   (state) => { state.status = "loading"; })
    .addCase(runCrawlDetails.fulfilled, (state, action) => { state.results = action.payload; state.status = "done"; })
    .addCase(runCrawlDetails.rejected,  (state) => { state.status = "error"; });
},
});

export const { clearResults } = searchSlice.actions;
export default configureStore({ reducer: { search: searchSlice.reducer } });