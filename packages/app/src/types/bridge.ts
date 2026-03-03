/** Message sent from MCP server to web app via WebSocket relay */
interface BridgeRequest {
  requestId: string;
  method: string;
  params: Record<string, unknown>;
}

/** Response from web app back to MCP server via WebSocket relay */
interface BridgeResponse {
  requestId: string;
  result?: unknown;
  error?: {
    code: string;
    message: string;
  };
}

export type { BridgeRequest, BridgeResponse };
