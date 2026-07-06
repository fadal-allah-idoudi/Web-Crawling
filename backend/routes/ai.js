const express = require("express");
const router = express.Router();
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const { spawn } = require("child_process");
const CRAWLER = path.join(__dirname, "../../frentend/app/crawler");


router.post("/more-details", async (req, res) => {
  const { results } = req.body;

  const child = exec(
    `python more_details_runner.py`,
    { cwd: CRAWLER },
    (err, stdout, stderr) => {
      console.log("STDOUT:", stdout);
      console.log("STDERR:", stderr);

      if (err) {
        console.error(err);
        return res.status(500).json({ error: err.message, stderr });
      }

      try {
        const data = JSON.parse(stdout);
        res.json({ results: data });
      } catch (e) {
        res.status(500).json({ error: "Could not parse python output", raw: stdout });
      }
    }
  );

  // write the JSON data to the child process's stdin instead of the command string
  child.stdin.write(JSON.stringify(results));
  child.stdin.end();
});
router.post("/crawl", (req, res) => {
  const { city = "Tunis", category = "restaurants" } = req.body;

  exec(
    `python run_crawler.py "${city}" "${category}"`,
    { cwd: CRAWLER },
    (err, stdout, stderr) => {
      console.log("STDOUT:");
      console.log(stdout);
      console.log("STDERR:");
      console.log(stderr);

      if (err) {
        console.error(err);
        return res.status(500).json({ error: err.message, stderr });
      }

      const data = JSON.parse(fs.readFileSync(path.join(CRAWLER, "results.json")));
      res.json({ results: data });
    }
  );
});
router.post("/save", async (req, res) => {
  const { results } = req.body;

  const routes = {
    restaurants: "restaurant",
    hotels: "hotel",
    schools: "school",
    deliveries: "delivery",
    magazins: "magazin",
  };

  let saved = 0;
  for (const row of results) {
    const r = routes[row.category];
    if (!r) continue;
    try {
      const res2 = await axios.get(`http://localhost:3001/${r}/exists/${row.business_name}`);
      if (!res2.data.exists) {
        await axios.post(`http://localhost:3001/${r}/add`, row);
        saved++;
      }
    } catch (e) {
      console.log("failed:", row.business_name);
    }
  }

  res.json({ saved });
});

let gradioProcess = null;

router.post("/start-agent", (req, res) => {
  
  if (gradioProcess) {
    return res.json({ ok: true, message: "already running" });
  }

  gradioProcess = spawn("python", ["chatbot.py"], { cwd: CRAWLER });

  gradioProcess.on("close", () => {
    gradioProcess = null;
  });

  // wait 3 seconds for Gradio to start then respond
  setTimeout(() => {
    res.json({ ok: true });
  }, 3000);
});
module.exports = router;









