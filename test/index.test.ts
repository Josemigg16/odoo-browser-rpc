import { describe, expect, test, mock, beforeAll, afterAll } from "bun:test";
import { OdooClient } from "../src/client";

// Mock global fetch
const originalFetch = global.fetch;

describe("OdooClient", () => {
    const baseUrl = "http://localhost:8069";
    let client: OdooClient;

    beforeAll(() => {
        client = new OdooClient(baseUrl);
    });

    afterAll(() => {
        global.fetch = originalFetch;
    });

    test("constructor should strip trailing slash", () => {
        const c = new OdooClient("http://example.com/");
        // @ts-ignore - accessing private propery for test
        expect(c.baseUrl).toBe("http://example.com");
    });

    test("call_kw should format request correctly", async () => {
        const mockFetch = mock(async (url, options) => {
            const body = JSON.parse(options.body);

            expect(url).toBe("http://localhost:8069/web/dataset/call_kw/res.users/web_search_read");
            expect(options.method).toBe("POST");
            expect(options.headers["Content-Type"]).toBe("application/json");

            expect(body.jsonrpc).toBe("2.0");
            expect(body.method).toBe("call");
            expect(body.params.model).toBe("res.users");
            expect(body.params.method).toBe("web_search_read");
            expect(body.params.args).toEqual([]);
            expect(body.params.kwargs.context.lang).toBe("es_ES");

            return new Response(JSON.stringify({
                jsonrpc: "2.0",
                id: body.id,
                result: { records: [], length: 0 }
            }));
        });

        global.fetch = mockFetch;

        const result = await client.call("res.users", "web_search_read", [], {
            context: { lang: "es_ES" }
        });

        expect(result).toEqual({ records: [], length: 0 });
        expect(mockFetch).toHaveBeenCalled();
    });

    test("webSearchRead should use helper correctly", async () => {
        const mockFetch = mock(async (url, options) => {
            const body = JSON.parse(options.body);

            expect(body.params.method).toBe("web_search_read");
            expect(body.params.kwargs.domain).toEqual([["id", ">", 0]]);
            expect(body.params.kwargs.limit).toBe(10);

            return new Response(JSON.stringify({
                jsonrpc: "2.0",
                id: body.id,
                result: { records: [{ id: 1, name: "Admin" }], length: 1 }
            }));
        });

        global.fetch = mockFetch;

        const result = await client.webSearchRead("res.users", {
            domain: [["id", ">", 0]],
            limit: 10
        });

        expect(result.records[0].name).toBe("Admin");
    });
});
