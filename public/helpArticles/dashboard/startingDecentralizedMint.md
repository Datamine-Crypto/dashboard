# How to Start a Decentralized Mint (All Ecosystems)

This guide explains how to start a decentralized mint on the Datamine Network, allowing you to generate FLUX/ArbiFLUX tokens by staking your DAM tokens. To proceed, ensure your MetaMask wallet has both DAM and ETH/Arbitrum ETH.

## Authorizing Smart Contract

In order to start your validator, you need to authorize the Datamine smart contract to interact with your Ethereum wallet (which costs a small gas fee). This option will only be available after you have connected your MetaMask wallet to Datamine ecosystem.

![Liquidity Dashboard](../../helpArticles/assets/images/pngs/lockingInDam/lockin1.png)

By pressing Enable, Datamine checks your DAM and ETH/Arbitrum ETH balances before allowing you to start your validator. Every transaction or smart contract in Ethereum requires gas. Starting a validator is done via a smart contract. If you do not have enough native token (ETH/Arbitrum ETH) to pay a small gas fee, you will be unable to start your validator. Therefore, we recommend that you have a starting balance of ~$200 in native token.

![You'll need a bit of Ethereum](../../helpArticles/assets/images/pngs/lockingInDam/lockin2.png#_maxWidth=512)

## Starting Datamine Validator

## Step 1

You can now begin by clicking the "Start Validator" button. After paying a small gas fee for starting your validator, you will instantly start generating FLUX/ArbiFLUX tokens in your dashboard (**with every single block ~ 12 seconds, you generate of 0.00000001 FLUX/ArbiFLUX per 1 DAM in validator**)

![Start Validator](../../helpArticles/assets/images/pngs/lockingInDam/lockin3.png)

## Step 2

To continue, enter how many DAM tokens you wish to use for your validator. You can stop your validator to get 100% of DAM tokens back at any time.

![Start Validator Dialog](../../helpArticles/assets/images/pngs/lockingInDam/lockin4.png#_maxWidth=512)

## Step 3

Select a Minting Address option:

- **Self Minting (I want to mint my own tokens):** You mint your FLUX/ArbiFLUX/LOCK tokens manually, when you choose. The minted tokens go to your wallet, or to an address that you select for each mint. Your address is the minter.
- **Delegated Minting (Another address mints for me):** You enter the minter address (e.g. your hot wallet, while your validator address stays in cold storage). Only this address can mint the tokens of your validator. Your validator address cannot mint. The minter can send the minted tokens to any address, also to its own, so use an address that you control or trust. The minter cannot unlock or move your locked tokens. To change the minter, you must stop your validator and start it again. The stop loses all unminted tokens and the time bonus. Check each character of the minter address before you continue.
- **Automatic Recompounding (LOCK only, recommended):** A smart contract mints your LOCK tokens for you and burns them to your validator. Each burn increases your burn multiplier, so your validator generates more LOCK over time. A share of each mint pays for the automated transaction. The smart contract cannot unlock or move your ArbiFLUX tokens. You can pause Automatic Recompounding at any time, without penalty, to mint LOCK to your own address.

Please follow directions in MetaMask window to confirm the mint starting transaction. We recommend selecting GAS FEE to FAST to ensure your transactions process quickly. You can select Fast after pressing "EDIT" under Gas Fee.

![Metamask Popup](../../helpArticles/assets/images/pngs/lockingInDam/lockin5.png#_maxWidth=512)

![Awaiting Confirmation](../../helpArticles/assets/images/pngs/lockingInDam/lockin6.png#_maxWidth=512)

Allow transaction to confirm.

Congratulations, your validator is now started! You are now generating FLUX/ArbiFLUX tokens. You can stop your validator at any time to get 100% of your DAM tokens back.

**Stopping a validator will cause you to lose your current time bonus. Any unminted FLUX/ArbiFLUX tokens will also be lost. We recommend that you mint your FLUX/ArbiFLUX tokens before stopping a validator.**
