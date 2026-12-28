# After You Sit: the free guide (PDF)

`guide.html` is the source of `/downloads/after-you-sit-guide.pdf`, the gift on
`/after-you-sit.html`. To change the PDF, edit `guide.html`, then run this from
the top folder of the repository (needs Node and Playwright):

    node tools/depth-guide/build.js

It also redraws the link preview picture, `/img/og-after-you-sit.jpg`.
The ten questions appear in both `guide.html` and `/depth/depth.js`. Keep them the same.
