// Lets any part of the app ask for the page to be drawn again without knowing how. ui/draw.js signs up to do it.
let drawPage = () => {};
export const onRedraw = draw => {
  drawPage = draw;
};
export const redraw = () => drawPage();
