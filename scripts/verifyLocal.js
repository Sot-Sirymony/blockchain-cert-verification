const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

async function main() {
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const addressData = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "frontend-react", "src", "contract-address.json"), "utf8"));
  const abi = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "frontend-react", "src", "abi.json"), "utf8"));

  const contract = new ethers.Contract(addressData.address, abi, provider);
  const result = await contract.verifyCertificate("demo-hash-001");
  console.log(result);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
