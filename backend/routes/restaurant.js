const router = require("express").Router()
const Restaurant=require("../model/Restaurant")
router.get('/all',async(req,res)=>{
    
    try {
    const Restaurants=await Restaurant.find()
    return res.status(200).json({
      status: "ok",
      data: Restaurants, 
      msg: "Successfully fetched Restaurants",
    });
  } catch (error) {
    console.error("Error fetching Restaurants:", error);
    return res.status(500).json({
      status: "error",
      msg: "Internal server error",
    });
  }
})

router.post("/add", async (req, res) => {
  try {
    const newRestaurant = new Restaurant({
      ...req.body,
      ALCOHOL: "unknown",
    });
    const savedRestaurant = await newRestaurant.save();

    res.status(201).json({
      status: "ok",
      msg: "Restaurant created successfully",
      data: savedRestaurant,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      status: "error",
      msg: "Failed to create Restaurant",
    });
  }
});
router.get("/exists/:name", async (req, res) => {
  try {
    const name = req.params.name;

    const exists = await Restaurant.findOne({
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