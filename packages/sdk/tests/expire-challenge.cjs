// Run against the compiled program with a controllable clock and real SPL transfers.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { BN, Program, web3 } = require("@coral-xyz/anchor");
const { AccountLayout, TOKEN_PROGRAM_ID: SPL_TOKEN_PROGRAM_ID } = require("@solana/spl-token");
const { FailedTransactionMetadata, LiteSVM } = require("litesvm");
const idl = require("../src/idl/njord.json");

const { Keypair, PublicKey, Transaction } = web3;
const key = () => Keypair.generate().publicKey;
// Anchor accepts only its bundled web3.js PublicKey; spl-token exports a newer one.
const TOKEN_PROGRAM_ID = new PublicKey(SPL_TOKEN_PROGRAM_ID.toBase58());

for (const [status, now] of [
  ["pending", 100n],
  ["evidenceSubmitted", 101n],
]) {
  test(`${status} challenge expires permissionlessly and settles in full`, async () => {
    const svm = new LiteSVM();
    const program = new Program(idl, { connection: null });
    const coder = program.coder.accounts;
    const pda = (seed, ...keys) =>
      PublicKey.findProgramAddressSync([Buffer.from(seed), ...keys], program.programId);
    const payer = Keypair.generate();
    svm.airdrop(payer.publicKey, 1_000_000_000n);
    svm.addProgramFromFile(program.programId, "target/deploy/njord.so");

    function store(address, owner, data) {
      svm.setAccount(address, { owner, data, lamports: 10_000_000, executable: false });
    }
    async function fixture(name, address, fields) {
      // Zero-fill unrelated fields using the shipped IDL's account layout.
      const defaults = coder.decodeUnchecked(name, Buffer.alloc(1024));
      store(address, program.programId, await coder.encode(name, { ...defaults, ...fields }));
    }
    const read = (name, address) => coder.decode(name, Buffer.from(svm.getAccount(address).data));
    const mint = key();
    function tokens(address, owner, amount) {
      const data = Buffer.alloc(AccountLayout.span);
      AccountLayout.encode({ ...AccountLayout.decode(data), mint, owner, amount, state: 1 }, data);
      store(address, TOKEN_PROGRAM_ID, data);
    }
    const balance = (address) =>
      AccountLayout.decode(Buffer.from(svm.getAccount(address).data)).amount;
    async function send(method, expectedError) {
      svm.expireBlockhash();
      const tx = new Transaction({
        feePayer: payer.publicKey,
        recentBlockhash: svm.latestBlockhash(),
      });
      tx.add(await method.instruction());
      tx.sign(payer);
      const result = svm.sendTransaction(tx);
      if (expectedError) {
        assert.ok(result instanceof FailedTransactionMetadata);
        assert.match(result.meta().logs().join("\n"), expectedError);
      } else if (result instanceof FailedTransactionMetadata) {
        assert.fail(result.toString());
      }
    }

    const attribution = key();
    const [challenge, bump] = pda("challenge", attribution.toBuffer());
    const [challengeEscrow] = pda("challenge_escrow", challenge.toBuffer());
    const challenger = key();
    const refund = key();
    const [config, configBump] = pda("protocol_config");
    const [campaign, campaignBump] = pda("campaign", Buffer.alloc(8));
    const treasury = key();
    const escrow = key();
    const affiliateRegistration = key();
    const affiliateProfile = key();
    const wallet = key();
    const affiliateTokenAccount = key();
    const bridge = key();
    const commission = new BN(900);
    await fixture("protocolConfig", config, { bump: configBump, treasury });
    await fixture("campaign", campaign, { bump: campaignBump, escrow, paymentMint: mint });
    await fixture("affiliateProfile", affiliateProfile, { wallet });
    await fixture("affiliateRegistration", affiliateRegistration, {
      affiliate: affiliateProfile,
      pendingEarnings: commission,
    });
    await fixture("bridge", bridge, {});
    await fixture("attribution", attribution, {
      campaign,
      affiliateRegistration,
      bridge,
      status: { challenged: {} },
      netCommission: commission,
      settlesAt: new BN(99),
    });
    await fixture("challenge", challenge, {
      attribution,
      challenger,
      bump,
      status: { [status]: {} },
      bondAmount: new BN(500),
      resolutionDeadline: new BN(100),
    });
    tokens(challengeEscrow, challenge, 500n);
    tokens(refund, challenger, 0n);
    tokens(escrow, campaign, 900n);
    tokens(affiliateTokenAccount, wallet, 0n);

    const expire = (destination = refund) =>
      program.methods.expireChallenge().accountsStrict({
        attribution,
        challenge,
        challengeEscrow,
        challengerTokenAccount: destination,
        tokenProgram: TOKEN_PROGRAM_ID,
      });
    const clock = svm.getClock();
    clock.unixTimestamp = 99n;
    svm.setClock(clock);
    await send(expire(), /ChallengeNotExpirable/);
    assert.equal(balance(challengeEscrow), 500n);
    assert.ok(read("attribution", attribution).status.challenged);

    clock.unixTimestamp = now;
    svm.setClock(clock);
    await send(expire(affiliateTokenAccount), /ConstraintTokenOwner/);
    await send(expire());
    assert.equal(balance(refund), 500n);
    assert.equal(balance(challengeEscrow), 0n);
    assert.ok(read("challenge", challenge).status.expired);
    assert.ok(read("attribution", attribution).status.pending);
    await send(expire(), /ChallengeNotExpirable/);

    await send(
      program.methods.settleAttribution().accountsStrict({
        payer: payer.publicKey,
        config,
        campaign,
        attribution,
        affiliateRegistration,
        affiliateProfile,
        escrow,
        affiliateTokenAccount,
        treasury,
        bridge,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
    );
    assert.equal(balance(affiliateTokenAccount), 900n);
    assert.ok(read("attribution", attribution).status.settled);
  });
}
