// test/InvestmentPool.updated.test.js
const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time, loadFixture } = require("@nomicfoundation/hardhat-network-helpers");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");

// ---------------------------
// Fixtures
// ---------------------------
async function deployFixture() {
  const [deployer, alice, bob, charlie, dave, eve] = await ethers.getSigners();
  const Factory = await ethers.getContractFactory("InvestmentPool");
  const pool = await Factory.deploy();
  await pool.waitForDeployment();
  return { pool, deployer, alice, bob, charlie, dave, eve };
}

async function onePoolFixture() {
  const ctx = await deployFixture();
  ctx.goal = ethers.parseEther("5");
  ctx.duration = 3600n;
  await ctx.pool.connect(ctx.alice).createPool(ctx.goal, ctx.duration);
  return ctx;
}

async function readyToClaimFixture() {
  const ctx = await deployFixture();
  ctx.goal = ethers.parseEther("1");
  await ctx.pool.connect(ctx.alice).createPool(ctx.goal, 120n);
  await ctx.pool.connect(ctx.bob).invest(1, { value: ctx.goal });
  return ctx;
}

async function failedPoolFixture() {
  const ctx = await deployFixture();
  ctx.goal = ethers.parseEther("2");
  await ctx.pool.connect(ctx.alice).createPool(ctx.goal, 60n);
  await ctx.pool.connect(ctx.bob).invest(1, { value: ethers.parseEther("0.7") });
  await ctx.pool.connect(ctx.charlie).invest(1, { value: ethers.parseEther("0.3") });
  const p = await ctx.pool.pools(1);
  await time.increaseTo(p.deadline + 1n);
  return ctx;
}

// ---------------------------
// createPool
// ---------------------------
describe("InvestmentPool — createPool()", function () {
  it("creates a pool and emits PoolCreated", async function () {
    const { pool, alice } = await loadFixture(deployFixture);
    const goal = ethers.parseEther("10");
    const duration = 7200n;

    const tx = await pool.connect(alice).createPool(goal, duration);
    await expect(tx)
      .to.emit(pool, "PoolCreated")
      .withArgs(1, alice.address, goal, anyValue);

    const stored = await pool.pools(1);
    expect(stored.id).to.equal(1);
    expect(stored.creator).to.equal(alice.address);
    expect(stored.target).to.equal(goal);
    expect(stored.TotalInvested).to.equal(0);
    expect(stored.isClosed).to.equal(false);

    // active lock set
    expect(await pool.hasActivePool(alice.address)).to.equal(true);
  });

  it("prevents zero goal or zero duration", async function () {
    const { pool, alice } = await loadFixture(deployFixture);
    await expect(pool.connect(alice).createPool(0, 10n)).to.be.revertedWith("Goal must be greater than 0");
    await expect(pool.connect(alice).createPool(1n, 0n)).to.be.revertedWith("Duration must be greater than 0");
  });

  it("enforces one-active-pool-per-creator", async function () {
    const { pool, alice } = await loadFixture(deployFixture);
    await pool.connect(alice).createPool(ethers.parseEther("1"), 3600n);
    await expect(
      pool.connect(alice).createPool(ethers.parseEther("2"), 3600n)
    ).to.be.revertedWith("You already have an active pool");
  });
});

// ---------------------------
// invest
// ---------------------------
describe("InvestmentPool — invest()", function () {
  it("accepts valid investments & tracks totals and investor list", async function () {
    const { pool, bob } = await loadFixture(onePoolFixture);
    const a1 = ethers.parseEther("1");
    await expect(pool.connect(bob).invest(1, { value: a1 }))
      .to.emit(pool, "Invested")
      .withArgs(1, bob.address, a1);

    const p = await pool.pools(1);
    expect(p.TotalInvested).to.equal(a1);

    // investor list includes bob once
    expect(await pool.getInvestorCount(1)).to.equal(1);
    const list = await pool.getPoolInvestors(1);
    expect(list).to.deep.equal([bob.address]);
  });

  it("accumulates multiple contributions from same investor without duplicating list entry", async function () {
    const { pool, bob } = await loadFixture(onePoolFixture);
    await pool.connect(bob).invest(1, { value: ethers.parseEther("0.5") });
    await pool.connect(bob).invest(1, { value: ethers.parseEther("0.25") });
    const p = await pool.pools(1);
    expect(p.TotalInvested).to.equal(ethers.parseEther("0.75"));
    expect(await pool.getInvestorCount(1)).to.equal(1);
  });

  it("adds distinct investors and preserves order", async function () {
    const { pool, bob, charlie, dave } = await loadFixture(onePoolFixture);
    await pool.connect(bob).invest(1, { value: ethers.parseEther("0.5") });
    await pool.connect(charlie).invest(1, { value: ethers.parseEther("0.4") });
    await pool.connect(dave).invest(1, { value: ethers.parseEther("0.6") });
    expect(await pool.getInvestorCount(1)).to.equal(3);
    const list = await pool.getPoolInvestors(1);
    expect(list).to.deep.equal([bob.address, charlie.address, dave.address]);
  });

  it("reverts for non-existent pool", async function () {
    const { pool, bob } = await loadFixture(onePoolFixture);
    await expect(pool.connect(bob).invest(999, { value: 1n })).to.be.revertedWith("Pool does not exist");
  });

  it("reverts if creator tries to invest", async function () {
    const { pool, alice } = await loadFixture(onePoolFixture);
    await expect(pool.connect(alice).invest(1, { value: 1n })).to.be.revertedWith("Creator cannot invest in own pool");
  });

  it("reverts if zero value", async function () {
    const { pool, bob } = await loadFixture(onePoolFixture);
    await expect(pool.connect(bob).invest(1, { value: 0n })).to.be.revertedWith("Must send ETH to invest");
  });

  it("reverts at and after deadline (strict)", async function () {
    const { pool, bob } = await loadFixture(onePoolFixture);
    const p = await pool.pools(1);

    // mine the next tx at a safe pre-deadline timestamp
await time.setNextBlockTimestamp(p.deadline - 2n);
await expect(pool.connect(bob).invest(1, { value: 1n })).to.emit(pool, "Invested");



    // at deadline: should revert
    await time.increaseTo(p.deadline);
    await expect(pool.connect(bob).invest(1, { value: 1n })).to.be.revertedWith("Pool has expired");
  });
});

// ---------------------------
// claimFunds (success path)
// ---------------------------
describe("InvestmentPool — claimFunds()", function () {
  it("creator can claim once goal met before deadline", async function () {
    const { pool, alice, bob } = await loadFixture(onePoolFixture);
    await pool.connect(bob).invest(1, { value: ethers.parseEther("5") });
    await expect(pool.connect(alice).claimFunds(1))
      .to.emit(pool, "FundsClaimed")
      .withArgs(1, alice.address, ethers.parseEther("5"));

    const p = await pool.pools(1);
    expect(p.isClosed).to.equal(true);
    expect(p.TotalInvested).to.equal(0);
    expect(await pool.hasActivePool(alice.address)).to.equal(false);
  });

  it("reverts for non-creator", async function () {
    const { pool, bob } = await loadFixture(readyToClaimFixture);
    await expect(pool.connect(bob).claimFunds(1)).to.be.revertedWith("Only creator can claim funds");
  });

  it("reverts with informative messages when goal not met", async function () {
    const { pool, alice, bob } = await loadFixture(onePoolFixture);
    await pool.connect(bob).invest(1, { value: ethers.parseEther("1") });
    // before deadline & goal not met
    await expect(pool.connect(alice).claimFunds(1)).to.be.revertedWith("Not ended yet or goal not met");

    // after deadline & goal not met
    const p = await pool.pools(1);
    await time.increaseTo(p.deadline + 1n);
    await expect(pool.connect(alice).claimFunds(1)).to.be.revertedWith("Goal not met");
  });

  it("prevents double claim", async function () {
    const { pool, alice, bob } = await loadFixture(onePoolFixture);
    await pool.connect(bob).invest(1, { value: ethers.parseEther("5") });
    await pool.connect(alice).claimFunds(1);
    await expect(pool.connect(alice).claimFunds(1)).to.be.revertedWith("Already closed");
  });
});

// ---------------------------
// claimRefund (manual, failed path)
// ---------------------------
describe("InvestmentPool — claimRefund()", function () {
  it("investors can refund after failure", async function () {
    const { pool, bob } = await loadFixture(failedPoolFixture);
    const before = await ethers.provider.getBalance(bob.address);

    const tx = await pool.connect(bob).claimRefund(1);
    const receipt = await tx.wait();
    const gasUsed = receipt.gasUsed * receipt.gasPrice;

    const after = await ethers.provider.getBalance(bob.address);
    // bob invested 0.7, exact post-gas math is noisy — just check event and storage:
    await expect(tx).to.emit(pool, "Refunded").withArgs(1, bob.address, ethers.parseEther("0.7"));
    expect(await pool.investments(1, bob.address)).to.equal(0);
  });

  it("auto-closes the pool when everyone has refunded manually", async function () {
    const { pool, alice, bob, charlie } = await loadFixture(failedPoolFixture);

    await pool.connect(bob).claimRefund(1);
    let p = await pool.pools(1);
    expect(p.isClosed).to.equal(false); // not closed yet (charlie still pending)

    await pool.connect(charlie).claimRefund(1);
    p = await pool.pools(1);
    expect(p.isClosed).to.equal(true);
    expect(await pool.hasActivePool(alice.address)).to.equal(false);
  });

  it("reverts before deadline or if goal actually met", async function () {
    const { pool, alice, bob } = await loadFixture(onePoolFixture);
    await pool.connect(bob).invest(1, { value: ethers.parseEther("1") });
    await expect(pool.connect(bob).claimRefund(1)).to.be.revertedWith("Pool not ended");

    // make it successful instead
await pool.connect(bob).invest(1, { value: ethers.parseEther("4") });

// move past deadline so claimRefund hits the "Goal was met" branch
const p2 = await pool.pools(1);
await time.increaseTo(p2.deadline + 1n);

await expect(pool.connect(bob).claimRefund(1)).to.be.revertedWith("Goal was met");


  });

  it("reverts if caller has nothing to refund", async function () {
    const { pool, dave } = await loadFixture(failedPoolFixture);
    await expect(pool.connect(dave).claimRefund(1)).to.be.revertedWith("No investment to refund");
  });
});

// ---------------------------
// Automation (checkUpkeep / performUpkeep)
// ---------------------------
describe("InvestmentPool — Automation", function () {
  it("checkUpkeep finds a failed pool; performUpkeep refunds and closes", async function () {
    const { pool, alice, bob, charlie } = await loadFixture(deployFixture);
    await pool.connect(alice).createPool(ethers.parseEther("3"), 30n);
    await pool.connect(bob).invest(1, { value: ethers.parseEther("1") });
    await pool.connect(charlie).invest(1, { value: ethers.parseEther("1") });

    const p = await pool.pools(1);
    await time.increaseTo(p.deadline + 1n);

    const [needed, data] = await pool.checkUpkeep("0x");
    expect(needed).to.equal(true);
    const id = ethers.AbiCoder.defaultAbiCoder().decode(["uint256"], data)[0];
    expect(id).to.equal(1n);

    const tx = await pool.performUpkeep(data);
    await expect(tx).to.emit(pool, "Refunded").withArgs(1, bob.address, ethers.parseEther("1"));
    await expect(tx).to.emit(pool, "Refunded").withArgs(1, charlie.address, ethers.parseEther("1"));

    const afterPool = await pool.pools(1);
    expect(afterPool.isClosed).to.equal(true);
    expect(afterPool.TotalInvested).to.equal(0);
    expect(await pool.hasActivePool(alice.address)).to.equal(false);
    expect(await pool.refundProcessed(1)).to.equal(true);
  });

  it("checkUpkeep false for active or successful pools", async function () {
    const { pool, alice, bob } = await loadFixture(onePoolFixture);
    // active (not failed yet)
    let [needed] = await pool.checkUpkeep("0x");
    expect(needed).to.equal(false);

    // make it successful
    await pool.connect(bob).invest(1, { value: ethers.parseEther("5") });
    [needed] = await pool.checkUpkeep("0x");
    expect(needed).to.equal(false);
  });

  it("prevents double performUpkeep", async function () {
    const { pool } = await loadFixture(failedPoolFixture);
    const data = ethers.AbiCoder.defaultAbiCoder().encode(["uint256"], [1n]);
    await pool.performUpkeep(data);
    await expect(pool.performUpkeep(data)).to.be.revertedWith("Refunds already processed");
  });
});

// ---------------------------
// One-active-pool lifecycle
// ---------------------------
describe("InvestmentPool — one-active-pool lifecycle", function () {
  it("creator can create another pool after successful claim", async function () {
    const { pool, alice, bob } = await loadFixture(deployFixture);
    await pool.connect(alice).createPool(ethers.parseEther("1"), 3600n);
    await pool.connect(bob).invest(1, { value: ethers.parseEther("1") });
    await pool.connect(alice).claimFunds(1);

    expect(await pool.hasActivePool(alice.address)).to.equal(false);

    await expect(
      pool.connect(alice).createPool(ethers.parseEther("2"), 3600n)
    ).to.emit(pool, "PoolCreated").withArgs(2, alice.address, ethers.parseEther("2"), anyValue);
  });

  it("creator can create another pool after automation refunds close the failed pool", async function () {
    const { pool, alice, bob } = await loadFixture(deployFixture);
    await pool.connect(alice).createPool(ethers.parseEther("2"), 10n);
    await pool.connect(bob).invest(1, { value: ethers.parseEther("1") });
    const p = await pool.pools(1);
    await time.increaseTo(p.deadline + 1n);

    const data = ethers.AbiCoder.defaultAbiCoder().encode(["uint256"], [1n]);
    await pool.performUpkeep(data);

    await expect(
      pool.connect(alice).createPool(ethers.parseEther("3"), 3600n)
    ).to.emit(pool, "PoolCreated").withArgs(2, alice.address, ethers.parseEther("3"), anyValue);
  });

  it("creator can create another pool after all manual refunds close the failed pool", async function () {
    const { pool, alice, bob, charlie } = await loadFixture(deployFixture);
    await pool.connect(alice).createPool(ethers.parseEther("3"), 10n);
    await pool.connect(bob).invest(1, { value: ethers.parseEther("1") });
    await pool.connect(charlie).invest(1, { value: ethers.parseEther("1") });
    const p = await pool.pools(1);
    await time.increaseTo(p.deadline + 1n);

    await pool.connect(bob).claimRefund(1);
    await pool.connect(charlie).claimRefund(1);

    // now closed via auto-close; creator can create again
    await expect(
      pool.connect(alice).createPool(ethers.parseEther("1"), 3600n)
    ).to.emit(pool, "PoolCreated").withArgs(2, alice.address, ethers.parseEther("1"), anyValue);
  });
});
