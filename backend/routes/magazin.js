const router = require("express").Router()
const magazin=require("../model/Magazin")
router.get('/all',async(req,res)=>{
    
    try {
    const magazins=await magazin.find()
    return res.status(200).json({
      status: "ok",
      data: magazins, 
      msg: "Successfully fetched magazin",
    });
  } catch (error) {
    console.error("Error fetching magazin:", error);
    return res.status(500).json({
      status: "error",
      msg: "Internal server error",
    });
  }
})
router.post("/add", async (req, res) => {
  try {
    const newmagazin = new magazin({
      ...req.body,
      ALCOHOL: "unknown",
    });
    const savedmagazin = await newmagazin.save();

    res.status(201).json({
      status: "ok",
      msg: "magazin created successfully",
      data: savedmagazin,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      status: "error",
      msg: "Failed to create magazin",
    });
  }
});
router.get("/exists/:name", async (req, res) => {
  try {
    const name = req.params.name;

    const exists = await magazin.findOne({
      business_name: name,
    });

    res.status(200).json({
      status: "ok",
      exists: exists ? true : false,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      status: "error",
      msg: "Failed to check existence",
    });
  }
});
module.exports = router;