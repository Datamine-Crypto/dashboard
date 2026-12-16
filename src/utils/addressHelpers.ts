/**
 * Helpers for comparing and normalising Ethereum addresses.
 *
 * Ethereum addresses are case-insensitive, but their EIP-55 checksum form mixes case to
 * encode a checksum. The same address therefore reaches us in different casings depending
 * on where it came from:
 *
 *   - viem returns checksummed addresses from contract reads
 *   - our ecosystem configs are hand-written and inconsistent (ArbiFLUX appears checksummed
 *     in one file and lowercase in another)
 *   - users paste addresses in whatever casing they copied
 *   - localStorage holds whatever was written by an older build
 *
 * Comparing any of those with `===` silently returns false for addresses that are in fact
 * the same. Always use `isSameAddress` instead.
 */

import { isAddress, zeroAddress } from 'viem';

/**
 * Normalises an address for comparison or storage.
 *
 * @returns The lowercased, trimmed address, or an empty string for nullish input.
 */
export const normalizeAddress = (address: string | null | undefined): string => {
	if (!address) {
		return '';
	}
	return address.trim().toLowerCase();
};

/**
 * Case-insensitive address equality.
 *
 * Two nullish values are NOT considered equal — an absent address should not match another
 * absent address, otherwise "no minter set" would compare equal to "no address selected".
 */
export const isSameAddress = (left: string | null | undefined, right: string | null | undefined): boolean => {
	if (!left || !right) {
		return false;
	}
	return normalizeAddress(left) === normalizeAddress(right);
};

/**
 * True when `address` appears anywhere in `addresses`, ignoring case.
 */
export const containsAddress = (addresses: readonly string[], address: string | null | undefined): boolean => {
	if (!address) {
		return false;
	}
	const normalized = normalizeAddress(address);
	return addresses.some((candidate) => normalizeAddress(candidate) === normalized);
};

/**
 * Checks an address that came from outside the application (typed by the user, from the URL, or
 * from `localStorage`) before the dashboard uses it in a transaction or a smart contract read.
 *
 * An address with upper case and lower case letters must have a correct EIP-55 checksum. The
 * checksum finds almost all typing and copy errors. This is important because tokens sent to a
 * wrong address cannot be returned. An address in lower case only has no checksum and is accepted.
 *
 * The zero address is not accepted: no person has its key, so it is never a correct target.
 *
 * @returns The address without spaces around it, or `null` if it is not a valid address.
 */
export const getValidAddress = (address: string | null | undefined): string | null => {
	const trimmedAddress = address?.trim();
	if (!trimmedAddress || !isAddress(trimmedAddress) || isSameAddress(trimmedAddress, zeroAddress)) {
		return null;
	}
	return trimmedAddress;
};

/**
 * Keeps only the valid addresses of a list that came from outside the application.
 */
export const getValidAddresses = (addresses: unknown[]): string[] =>
	addresses
		.map((address) => (typeof address === 'string' ? getValidAddress(address) : null))
		.filter((address): address is string => address !== null);
