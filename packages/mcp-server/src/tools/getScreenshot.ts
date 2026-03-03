import { Effect } from 'effect';
import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getScreenshotTool = {
  name: 'mockscene_get_screenshot',
  description:
    'Capture a screenshot of a specific node by ID. Returns the image as base64-encoded data. Defaults to 1x scale (sufficient for layout checks). Use scale=2 to read small text or inspect fine details.',
  inputSchema: z.object({
    nodeId: z.string().describe('The ID of the node to capture'),
    scale: z.number().min(0.5).max(4).optional().describe('Render scale factor. 1 (default) for layout checks, 2 for fine details.'),
    transparent: z.boolean().optional().describe('Whether to return PNG with transparent background (default: false, returns JPEG).'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getScreenshot', params).pipe(
      Effect.map((result) => {
        const img = result as { data: string; mimeType: string };
        return { _imageContent: true, data: img.data, mimeType: img.mimeType };
      }),
    );
  },
};

export { getScreenshotTool };
