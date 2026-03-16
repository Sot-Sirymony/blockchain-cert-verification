const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const CertificateRegistry = await hre.ethers.getContractFactory("CertificateRegistry");
  const registry = await CertificateRegistry.deploy();
  await registry.waitForDeployment();

  const address = await registry.getAddress();
  console.log("CertificateRegistry deployed to:", address);

  const artifact = await hre.artifacts.readArtifact("CertificateRegistry");
  const frontendDir = path.join(__dirname, "..", "frontend-react", "src");
  if (!fs.existsSync(frontendDir)) fs.mkdirSync(frontendDir, { recursive: true });

  fs.writeFileSync(
    path.join(frontendDir, "contract-address.json"),
    JSON.stringify({ address }, null, 2)
  );
  fs.writeFileSync(
    path.join(frontendDir, "abi.json"),
    JSON.stringify(artifact.abi, null, 2)
  );

  // keep compatibility with old static frontend folder too
  const legacyFrontendDir = path.join(__dirname, "..", "frontend");
  if (fs.existsSync(legacyFrontendDir)) {
    fs.writeFileSync(path.join(legacyFrontendDir, "contract-address.json"), JSON.stringify({ address }, null, 2));
    fs.writeFileSync(path.join(legacyFrontendDir, "abi.json"), JSON.stringify(artifact.abi, null, 2));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
