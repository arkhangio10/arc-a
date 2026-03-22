const fs = require("node:fs");
const path = require("node:path");
const { keccak256, toUtf8Bytes } = require("ethers");
const hre = require("hardhat");

function bytes32FromString(value) {
  return keccak256(toUtf8Bytes(value));
}

async function deploy(name, ...args) {
  const factory = await hre.ethers.getContractFactory(name);
  const contract = await factory.deploy(...args);
  await contract.waitForDeployment();
  return contract;
}

async function maybeRegisterAgent(registry, agentId, agentAddress, metadataURI) {
  if (!agentId || !agentAddress) return;
  const tx = await registry.registerAgent(bytes32FromString(agentId), agentAddress, metadataURI || "");
  await tx.wait();
}

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();

  const owner = process.env.REGISTRY_OWNER_ADDRESS || deployer.address;
  const deploymentLabel = process.env.DEPLOYMENT_LABEL || `chain-${network.chainId}`;

  const agentIdentity = await deploy("AgentIdentityRegistry", owner);
  const claimSettlement = await deploy("ClaimSettlementRegistry", owner);
  const claimValidation = await deploy("ClaimValidationRegistry", owner);
  const agentReputation = await deploy("AgentReputationRegistry", owner);

  const coderAgentAddress = process.env.DEFAULT_CODER_AGENT_ADDRESS || deployer.address;
  const validatorAgentAddress = process.env.DEFAULT_VALIDATOR_AGENT_ADDRESS || deployer.address;

  await maybeRegisterAgent(
    agentIdentity,
    process.env.DEFAULT_CODER_AGENT_ID || "agent_001",
    coderAgentAddress,
    process.env.DEFAULT_CODER_AGENT_METADATA_URI || "ipfs://arc-a/agent_001",
  );
  await maybeRegisterAgent(
    agentIdentity,
    process.env.DEFAULT_VALIDATOR_AGENT_ID || "val_001",
    validatorAgentAddress,
    process.env.DEFAULT_VALIDATOR_AGENT_METADATA_URI || "ipfs://arc-a/val_001",
  );

  const output = {
    deployment_label: deploymentLabel,
    chain_id: Number(network.chainId),
    deployer: deployer.address,
    owner,
    contracts: {
      AGENT_REGISTRY_ADDRESS: await agentIdentity.getAddress(),
      SETTLEMENT_REGISTRY_ADDRESS: await claimSettlement.getAddress(),
      VALIDATION_REGISTRY_ADDRESS: await claimValidation.getAddress(),
      REPUTATION_REGISTRY_ADDRESS: await agentReputation.getAddress(),
    },
    registered_agents: {
      DEFAULT_CODER_AGENT_ID: process.env.DEFAULT_CODER_AGENT_ID || "agent_001",
      DEFAULT_CODER_AGENT_ADDRESS: coderAgentAddress,
      DEFAULT_VALIDATOR_AGENT_ID: process.env.DEFAULT_VALIDATOR_AGENT_ID || "val_001",
      DEFAULT_VALIDATOR_AGENT_ADDRESS: validatorAgentAddress,
    },
  };

  const outDir = path.join(process.cwd(), "deployments");
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${deploymentLabel}.json`);
  fs.writeFileSync(outFile, JSON.stringify(output, null, 2));

  console.log(JSON.stringify(output, null, 2));
  console.log(`Deployment saved to ${outFile}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
