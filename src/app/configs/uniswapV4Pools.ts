/**
 * Uniswap V4 pools whose token amounts count toward an ecosystem's available liquidity.
 *
 * V4 pools have no address of their own (all tokens sit in the shared PoolManager), so a pool is
 * identified by its pool ID and read through the network's StateView contract. A pool side counts
 * toward the lockable or mintable token only when its address matches that ecosystem's token, so the
 * same pool can be listed by several ecosystems.
 */
export interface UniswapV4LiquidityPool {
	/** keccak256 of the ABI-encoded pool key. */
	poolId: string;
	/** V4 orders the two currencies by address: token0 is the lower address. */
	token0Address: string;
	token1Address: string;
}

/** LOCK / ArbiFLUX on Arbitrum (0.9% fee tier). */
export const lockArbiFluxUniswapV4Pool: UniswapV4LiquidityPool = {
	poolId: '0x21ca8ee7e2673f5b4e8c658b9009c689f5e434e30e769cc957e805b303c87bd9',
	// LOCK
	token0Address: '0x454F676D44DF315EEf9B5425178d5a8B524CEa03',
	// ArbiFLUX
	token1Address: '0x64081252c497FCfeC247a664e9D10Ca8eD71b276',
};
