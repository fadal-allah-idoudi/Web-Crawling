const express = require("express");
const mongoose = require("mongoose");
const config = require("config");
const cors = require("cors");


const app =express();
app.use(express.json());
app.use(cors());
const mongo_url = config.get("mongo_url");

const delivery=require("./routes/delivery");
const hotel=require("./routes/hotel");
const magazin=require("./routes/magazin");
const restaurant=require("./routes/restaurant");
const school=require("./routes/school");
const ai=require("./routes/ai");

mongoose
  .connect(mongo_url)
  .then(() => console.log("MongoDB connected..."))
  .catch((err) => console.log(err));

app.use("/delivery",delivery);
app.use("/hotel",hotel);
app.use("/magazin",magazin);
app.use("/restaurant",restaurant);
app.use("/school",school);
app.use("/ai",ai);
const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`Server running on port ${port}`));
