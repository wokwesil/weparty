import { describe, expect, it } from "vitest";
import { detectDevice } from "@/lib/install";

const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";

describe("detectDevice", () => {
  it.each([
    [`${IOS} Version/18.5 Mobile/15E148 Safari/604.1`, 5, "ios-safari"],
    [`${IOS} CriOS/140.0 Mobile/15E148 Safari/604.1`, 5, "ios-other"],
    [`${IOS} Mobile/15E148 Instagram 390.0`, 5, "in-app"],
    [`${IOS} Mobile/15E148 musical_ly_40.0 BytedanceWebview`, 5, "in-app"],
    [`${ANDROID} Chrome/140.0 Mobile Safari/537.36`, 5, "android"],
    [`${ANDROID.replace("Pixel 9", "Pixel 9; wv")} Version/4.0 Chrome/140.0 Mobile Safari/537.36 Instagram 390.0`, 5, "in-app"],
    [MAC, 0, "desktop"],
    [MAC, 5, "ios-safari"], // iPad
  ])("%s", (ua, touch, expected) => expect(detectDevice(ua, touch)).toBe(expected));
});
