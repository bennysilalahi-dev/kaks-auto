import { loadFont } from "@remotion/fonts";
import { Composition, staticFile } from "remotion";
import { BRETZ_FRAMES, BretzShort } from "./bretz/BretzShort";
import { CastPreview } from "./CastPreview";
import { ICE_FRAMES, IceShort } from "./ice/IceShort";
import { IceCast } from "./ice/IceCast";
import { MailTest } from "./mail/MailTest";
import { CastleTest } from "./castle/CastleTest";
import { EiffelTest } from "./eiffel/EiffelTest";
import { EIFFEL_FRAMES, EiffelShort } from "./eiffel/EiffelShort";
import { EiffelCast } from "./eiffel/EiffelCast";
import { VIOLET_FRAMES, VioletShort } from "./violet/VioletShort";
import { VioletCast } from "./violet/VioletCast";
import { GriffinCast } from "./griffin/GriffinCast";
import { AlpsShort, ALPS_FRAMES } from "./alps/AlpsShort";
import { AlpsCast } from "./alps/AlpsCast";
import { BloodCast, BloodSets } from "./toon/BloodCast";
import { EVERY_FRAMES, EveryShort, EverySilent } from "./toon/every";
import { MUSA_FRAMES, MusaShort, MusaSilent } from "./toon/musa";
import { EdinTest } from "./edin/test";
import { EDIN_FRAMES, Edin3DShort, Edin3DSilent, EdinShort, EdinSilent } from "./edin/shots";
import { MUSA3D_FRAMES, Musa3DShort, Musa3DSilent } from "./musa3d/shots";
import { EVERY3D_FRAMES, Every3DShort, Every3DSilent } from "./every3d/shots";
import { Blood3DCast } from "./blood3d/Blood3DCast";
import { Test3D } from "./blood3d/Test3D";
import { BLOOD3D_FRAMES, Blood3DShort, Blood3DSilent } from "./blood3d/Blood3DShort";
import { BLOOD_FRAMES, BloodShort, BloodShortSilent } from "./toon/BloodShort";
import { GRIFFIN_FRAMES, GriffinShort } from "./griffin/GriffinShort";
import { CastleCast } from "./castle/CastleCast";
import { CASTLE_FRAMES, CastleShort } from "./castle/CastleShort";
import { MAIL_FRAMES, MailShort } from "./mail/MailShort";
import { MailCast } from "./mail/MailCast";
import { MailTest2 } from "./mail/MailTest2";
import { SetPreview, SPATIAL_FRAMES, SpatialDemo } from "./SpatialDemo";
import { FPS, Short, TOTAL_FRAMES } from "./Short";
import { FONT } from "./three/common";

loadFont({ family: FONT, url: staticFile("fonts/LilitaOne.woff2") });

export const RemotionRoot: React.FC = () => {
  return (
    <>
    <Composition
      id="WaveShort"
      component={Short}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Composition id="BretzShort" component={BretzShort} durationInFrames={BRETZ_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="IceShort" component={IceShort} durationInFrames={ICE_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="IceCast" component={IceCast} durationInFrames={1} fps={FPS} width={1600} height={900} />
    <Composition id="MailTest2" component={MailTest2} durationInFrames={60} fps={FPS} width={540} height={960} />
    <Composition id="MailShort" component={MailShort} durationInFrames={MAIL_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="CastleShort" component={CastleShort} durationInFrames={CASTLE_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="CastleCast" component={CastleCast} durationInFrames={1} fps={FPS} width={1600} height={900} />
    <Composition id="EiffelShort" component={EiffelShort} durationInFrames={EIFFEL_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="EiffelCast" component={EiffelCast} durationInFrames={1} fps={FPS} width={1600} height={900} />
    <Composition id="VioletShort" component={VioletShort} durationInFrames={VIOLET_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="VioletCast" component={VioletCast} durationInFrames={1} fps={FPS} width={1600} height={900} />
    <Composition id="AlpsShort" component={AlpsShort} durationInFrames={ALPS_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="BloodShort" component={BloodShort} durationInFrames={BLOOD_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="BloodShortSilent" component={BloodShortSilent} durationInFrames={BLOOD_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="Blood3DShort" component={Blood3DShort} durationInFrames={BLOOD3D_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="Blood3DSilent" component={Blood3DSilent} durationInFrames={BLOOD3D_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="Test3D" component={Test3D} durationInFrames={8} fps={FPS} width={1080} height={1920} />
    <Composition id="Blood3DCast" component={Blood3DCast} durationInFrames={1} fps={FPS} width={1600} height={900} />
    <Composition id="Every3DShort" component={Every3DShort} durationInFrames={EVERY3D_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="Every3DSilent" component={Every3DSilent} durationInFrames={EVERY3D_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="EdinShort" component={EdinShort} durationInFrames={EDIN_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="EdinSilent" component={EdinSilent} durationInFrames={EDIN_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="Edin3DShort" component={Edin3DShort} durationInFrames={EDIN_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="Edin3DSilent" component={Edin3DSilent} durationInFrames={EDIN_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="EdinTest" component={EdinTest} durationInFrames={30} fps={FPS} width={1080} height={1920} />
    <Composition id="Musa3DShort" component={Musa3DShort} durationInFrames={MUSA3D_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="Musa3DSilent" component={Musa3DSilent} durationInFrames={MUSA3D_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="MusaShort" component={MusaShort} durationInFrames={MUSA_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="MusaSilent" component={MusaSilent} durationInFrames={MUSA_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="EveryShort" component={EveryShort} durationInFrames={EVERY_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="EverySilent" component={EverySilent} durationInFrames={EVERY_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="BloodCast" component={BloodCast} durationInFrames={1} fps={FPS} width={2200} height={1000} />
    <Composition id="BloodSets" component={BloodSets} durationInFrames={7} fps={FPS} width={1080} height={1920} />
    <Composition id="AlpsCast" component={AlpsCast} durationInFrames={1} fps={FPS} width={1600} height={900} />
    <Composition id="GriffinCast" component={GriffinCast} durationInFrames={1} fps={FPS} width={1600} height={900} />
    <Composition id="GriffinShort" component={GriffinShort} durationInFrames={GRIFFIN_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="EiffelTest" component={EiffelTest} durationInFrames={60} fps={FPS} width={1080} height={1920} />
    <Composition id="CastleTest" component={CastleTest} durationInFrames={60} fps={FPS} width={1080} height={1920} />
    <Composition id="MailCast" component={MailCast} durationInFrames={1} fps={FPS} width={1600} height={900} />
    <Composition id="MailTest" component={MailTest} durationInFrames={60} fps={FPS} width={1080} height={1920} />
    <Composition id="SpatialDemo" component={SpatialDemo} durationInFrames={SPATIAL_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="SetPreview" component={SetPreview} durationInFrames={3} fps={FPS} width={1080} height={1920} />
    <Composition id="CastPreview" component={CastPreview} durationInFrames={1} fps={FPS} width={1600} height={700} />
    </>
  );
};
