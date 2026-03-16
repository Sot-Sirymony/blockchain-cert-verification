const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

async function main() {
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const addressData = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "frontend-react", "src", "contract-address.json"), "utf8"));
  const abi = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "frontend-react", "src", "abi.json"), "utf8"));

  const signer = await provider.getSigner(0);
  const contract = new ethers.Contract(addressData.address, abi, signer);

  const tx = await contract.issueCertificate(
    "CERT-DEMO-001",
    "John Doe",
    "STU-2026-001",
    "Bachelor of Computer Science",
    "Demo University",
    "demo-hash-001",
    "demo-cid-001",
    "https://gateway.example/ipfs/demo-cid-001"
  );

  await tx.wait();
  console.log("Issued demo certificate");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
