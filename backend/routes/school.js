const router = require("express").Router()
const School=require("../model/School")
router.get('/all',async(req,res)=>{
    
    try {
    const Schools=await School.find()
    return res.status(200).json({
      status: "ok",
      data: Schools, 
      msg: "Successfully fetched School",
    });
  } catch (error) {
    console.error("Error fetching School:", error);
    return res.status(500).json({
      status: "error",
      msg: "Internal server error",
    });
  }
})
router.post("/add", async (req, res) => {
  try {
    const newSchool = new School(req.body);
    const savedSchool = await newSchool.save();

    res.status(201).json({
      status: "ok",
      msg: "School created successfully",
      data: savedSchool,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      status: "error",
      msg: "Failed to create School",
    });
  }
});
router.get("/exists/:name", async (req, res) => {
  try {
    const name = req.params.name;

    const exists = await School.findOne({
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