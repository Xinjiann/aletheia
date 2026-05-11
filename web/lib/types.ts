export type AletheiaEvent =
  | { type: "iteration_start"; payload: { number: number } }
  | { type: "model_text"; payload: { text: string } }
  | { type: "tool_call"; payload: { id: string; name: string; input: Record<string, unknown> } }
  | { type: "tool_result"; payload: { id: string; name: string; summary: string } }
  | {
      type: "finding_added";
      payload: {
        id: string;
        stance: string;
        quote: string;
        source_url: string;
        source_name?: string | null;
        language: string;
        region?: string | null;
      };
    }
  | { type: "phase_change"; payload: { phase: string } }
  | {
      type: "perspective";
      payload: {
        label: string;
        summary: string;
        finding_ids: string[];
        languages: string[];
        regions: string[];
      };
    }
  | { type: "done"; payload: { finished: boolean } }
  | { type: "error"; payload: { message: string } };

export type Finding = Extract<AletheiaEvent, { type: "finding_added" }>["payload"];
export type Perspective = Extract<AletheiaEvent, { type: "perspective" }>["payload"];
