import {
  simulate,
  type SimulationRequest,
  type WorkerResponse,
} from "./simulation";
self.onmessage = (event: MessageEvent<SimulationRequest>) => {
  let response: WorkerResponse;
  try {
    response = { ok: true, result: simulate(event.data) };
  } catch (error: unknown) {
    response = {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : "No se pudo ejecutar la simulación.",
    };
  }
  self.postMessage(response);
};
