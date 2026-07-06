const router = require("express").Router()
const Hotel=require("../model/Hotel")
router.get('/all',async(req,res)=>{
    
    try {
    const Hotels=await Hotel.find()
    return res.status(200).json({
      status: "ok",
      data: Hotels, 
      msg: "Successfully fetched Hotel",
    });
  } catch (error) {
    console.error("Error fetching Hotel:", error);
    return res.status(500).json({
      status: "error",
      msg: "Internal server error",
    });
  }
});

router.post("/add", async (req, res) => {
  try {
    const newHotel = new Hotel({
      ...req.body,
      ALCOHOL: "unknown",
    });
    const savedHotel = await newHotel.save();

    res.status(201).json({
      status: "ok",
      msg: "Hotel created successfully",
      data: savedHotel,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      status: "error",
      msg: "Failed to create Hotel",
    });
  }
});
router.get("/exists/:name", async (req, res) => {
  try {
    const name = req.params.name;

    const exists = await Hotel.findOne({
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