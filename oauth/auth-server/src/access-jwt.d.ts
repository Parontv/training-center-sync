export declare function verifyAccessJwt(token: string, options: { issuer: string; audience: string; fetcher?: typeof fetch }): Promise<string>;
