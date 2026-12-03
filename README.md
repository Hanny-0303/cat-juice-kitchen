# 喵喵榨汁铺

**[在线试玩](https://hanny-0303.github.io/cat-juice-kitchen/)** · [作品介绍、截图与玩法动图](https://github.com/Hanny-0303/cat-juice-kitchen-showcase)

猫咪面前有一杯不标容量的果汁。看看液面，挑几颗水果，再一颗一颗榨，看你能不能调出刚刚好的一杯。

前几关可以偷看部分配方。水果可以重复选，槽位不用填满；开始榨汁后，水果筐留在原位，逐颗点按槽里的水果。点击顶部的关卡按钮，可以查看当前关、已通关和未解锁的关卡。正常水果全榨完后才结算；如果榨到烂果，本杯立即结束。

## 本地运行

在仓库目录运行 `python3 -m http.server 4173 --directory docs`，然后打开 `http://localhost:4173/`。不需要安装依赖或构建。运行 `node check.mjs` 可以检查关卡生成、杯型和判定规则。

游戏源码在 `docs/`。GitHub Pages 直接发布 `main` 分支的 `/docs`。
