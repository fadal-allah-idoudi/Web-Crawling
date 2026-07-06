const router = require("express").Router()
const delivery=require("../model/Delivery")
router.get('/all',async(req,res)=>{
    
    try {
    const deliveries=await delivery.find()
    return res.status(200).json({
      status: "ok",
      data: deliveries, 
      msg: "Successfully fetched delivery",
    });
  } catch (error) {
    console.error("Error fetching delivery:", error);
    return res.status(500).json({
      status: "error",
      msg: "Internal server error",
    });
  }
})


router.post("/add", async (req, res) => {
  try {
    const newdelivery = new delivery({
      ...req.body,
      ALCOHOL: "unknown",
    });
    const saveddelivery = await newdelivery.save();

    res.status(201).json({
      status: "ok",
      msg: "delivery created successfully",
      data: saveddelivery,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      status: "error",
      msg: "Failed to create delivery",
    });
  }
});
router.get("/exists/:name", async (req, res) => {
  try {
    const name = req.params.name;

    const exists = await delivery.findOne({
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