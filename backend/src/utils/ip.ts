import { isIP } from "node:net";

export type IpFamily = 4 | 6;

export interface ParsedNetwork {
  normalized: string;
  family: IpFamily;
  prefix: number;
  value: bigint;
  mask: bigint;
}

const MAX_BITS: Record<IpFamily, number> = { 4: 32, 6: 128 };

const normalizeMappedIpv4 = (value: string): string => {
  const trimmed = value.trim().toLowerCase();
  const match = trimmed.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  return match?.[1] ?? trimmed;
};

const ipv4ToBigInt = (value: string): bigint =>
  value.split(".").reduce((result, octet) => {
    const parsed = Number(octet);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 255) {
      throw new Error("Invalid IPv4 address");
    }
    return (result << 8n) + BigInt(parsed);
  }, 0n);

const expandIpv6 = (value: string): number[] => {
  let address = value.toLowerCase();
  const zoneIndex = address.indexOf("%");
  if (zoneIndex >= 0) address = address.slice(0, zoneIndex);

  const ipv4Match = address.match(/(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (ipv4Match) {
    const ipv4 = ipv4ToBigInt(ipv4Match[1]);
    const high = Number((ipv4 >> 16n) & 0xffffn).toString(16);
    const low = Number(ipv4 & 0xffffn).toString(16);
    address = `${address.slice(0, ipv4Match.index)}${high}:${low}`;
  }

  const halves = address.split("::");
  if (halves.length > 2) throw new Error("Invalid IPv6 address");

  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;

  if ((halves.length === 1 && missing !== 0) || missing < 0) {
    throw new Error("Invalid IPv6 address");
  }

  const groups = [
    ...left,
    ...Array(halves.length === 2 ? missing : 0).fill("0"),
    ...right,
  ].map((group) => {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) throw new Error("Invalid IPv6 address");
    return Number.parseInt(group, 16);
  });

  if (groups.length !== 8) throw new Error("Invalid IPv6 address");
  return groups;
};

const ipv6ToBigInt = (value: string): bigint =>
  expandIpv6(value).reduce(
    (result, group) => (result << 16n) + BigInt(group),
    0n
  );

const buildMask = (family: IpFamily, prefix: number): bigint => {
  const bits = MAX_BITS[family];
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > bits) {
    throw new Error(`Prefix must be between 0 and ${bits}`);
  }
  if (prefix === 0) return 0n;
  return ((1n << BigInt(prefix)) - 1n) << BigInt(bits - prefix);
};

export const normalizeIp = (value: string): string => {
  const normalized = normalizeMappedIpv4(value);
  const family = isIP(normalized);
  if (family === 0) throw new Error("Invalid IP address");
  return normalized;
};

export const parseNetwork = (input: string): ParsedNetwork => {
  const raw = input.trim();
  if (!raw) throw new Error("IP address or CIDR is required");

  const slashParts = raw.split("/");
  if (slashParts.length > 2) throw new Error("Invalid CIDR notation");

  const address = normalizeMappedIpv4(slashParts[0]);
  const detected = isIP(address);
  if (detected !== 4 && detected !== 6) {
    throw new Error("Enter a valid IPv4, IPv6, or CIDR range");
  }

  const family = detected as IpFamily;
  const prefix =
    slashParts.length === 2
      ? Number(slashParts[1])
      : MAX_BITS[family];
  const mask = buildMask(family, prefix);
  const value = family === 4 ? ipv4ToBigInt(address) : ipv6ToBigInt(address);
  const networkValue = value & mask;

  return {
    normalized:
      prefix === MAX_BITS[family]
        ? address
        : `${address}/${prefix}`,
    family,
    prefix,
    value: networkValue,
    mask,
  };
};

export const networkContainsIp = (
  networkInput: string,
  ipInput: string
): boolean => {
  try {
    const network = parseNetwork(networkInput);
    const ip = normalizeIp(ipInput);
    const family = isIP(ip) as IpFamily;
    if (family !== network.family) return false;
    const value = family === 4 ? ipv4ToBigInt(ip) : ipv6ToBigInt(ip);
    return (value & network.mask) === network.value;
  } catch {
    return false;
  }
};