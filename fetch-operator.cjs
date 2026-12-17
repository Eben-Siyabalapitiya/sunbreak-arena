// Keep the Mixamo source asset out of the repository. Ship only inside the game.
const fs = require("fs"),
  file = "assets/operator.glb";
if (!fs.existsSync(file)) {
  const data = require("child_process").execFileSync(
    "curl",
    [
      "-fsSL",
      "--max-time",
      "90",
      "https://threejs.org/examples/models/gltf/Soldier.glb",
    ],
    { maxBuffer: 4000000 },
  );
  if (
    require("crypto").createHash("sha256").update(data).digest("hex") !==
    "dfb230fc1f942f259dd00281a1186953ad602fc5d69067ce63e24b2aa439736b"
  )
    throw Error("Unexpected operator revision");
  fs.writeFileSync(file, data);
}
