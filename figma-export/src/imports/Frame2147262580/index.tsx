import svgPaths from "./svg-l2jdo8uyjt";

function Button() {
  return (
    <div className="relative shrink-0 size-[50px]" data-name="Button">
      <svg className="absolute block inset-0 size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 50 50">
        <g id="Button">
          <path d={svgPaths.p2eec4d80} fill="var(--fill-0, white)" id="Vector" />
        </g>
      </svg>
    </div>
  );
}

function Button1() {
  return (
    <div className="relative shrink-0 size-[50px]" data-name="Button">
      <svg className="absolute block inset-0 size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 50 50">
        <g id="Button">
          <rect fill="var(--fill-0, black)" height="50" rx="25" width="50" />
          <path d={svgPaths.p1c6cba00} fill="var(--fill-0, white)" id="Vector" />
        </g>
      </svg>
    </div>
  );
}

function Group() {
  return (
    <div className="relative shrink-0 size-[16.52px]" data-name="Group">
      <svg className="absolute block inset-0 size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 16.5203 16.5203">
        <g id="Group">
          <path d={svgPaths.p3b66580} fill="var(--fill-0, white)" id="Vector" />
        </g>
      </svg>
    </div>
  );
}

function Button2() {
  return (
    <div className="content-stretch flex items-center justify-center relative rounded-[100px] shrink-0 size-[50px]" data-name="Button">
      <Group />
    </div>
  );
}

function Frame() {
  return (
    <div className="backdrop-blur-[16.29px] bg-[rgba(0,0,0,0.3)] content-stretch flex gap-[24px] items-center p-[8px] relative rounded-[914.045px] shadow-[0px_4.414px_21.401px_0px_rgba(0,0,0,0.25)] shrink-0">
      <Button />
      <Button1 />
      <Button2 />
    </div>
  );
}

export default function Frame1() {
  return (
    <div className="content-stretch flex flex-col items-center justify-center pb-[45px] px-[10px] relative size-full">
      <Frame />
    </div>
  );
}