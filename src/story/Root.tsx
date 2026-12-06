import { loadFont } from "@remotion/fonts";
import React from "react";
import { Composition, staticFile } from "remotion";
import { FONT } from "../three/common";
import { STORY_FRAMES, StoryShort, StorySilent } from "./engine";

loadFont({ family: FONT, url: staticFile("fonts/LilitaOne.woff2") });

export const StoryRoot: React.FC = () => (
  <>
    <Composition id="StoryShort" component={StoryShort} durationInFrames={STORY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="StorySilent" component={StorySilent} durationInFrames={STORY_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
