# 全球行业研究中心 V1 部署与更新

## 本次代码
新增 static/industry-research.js、static/industry-reports.json、static/industry-research-instructions.md、import_industry_reports.py；原 static/index.html 和 static/app.js 只增加导航、首页入口、渲染分支及缓存版本。未改 app.py、数据库适配、路由清单和既有课程数据。首批三个报告为原始网页核验及初步摘要，并非全量研究或逐页精读。

## Manus 生产部署
1. 确认当前生产源码与 GitHub main 的实际差异；不要把旧代码整库覆盖更新后的站点。若生产存在额外概念库入口或功能，保留并只合并本次行业模块文件及入口修改。
2. 备份生产托管数据库快照和部署版本，保持 DATABASE_URL、EVIDENCE_ADMIN_TOKEN、durable_sqlite.py、/health 及原路由。禁止将本地 SQLite 覆盖生产。
3. 在预发布环境合并代码，执行 node --check static/industry-research.js 和 node --check static/app.js；运行原项目测试及行业索引导入干跑。通过后发布。
4. 打开首页和导航，检查八个模块、报告列表、搜索筛选、详情、原文链接、收藏、已读、手机/电脑和夜间模式。核查旧课程、概念库、工作包、收藏、学习记录均可访问。检查 /health 与 /api/status。失败时回退代码部署，保留生产数据库。
5. 线上验证通过才报告已上线，并提供实际访问地址、版本及检查结果。

## 增量更新
以 static/industry-reports.json 为主库，schema_version=1，reports 数组，字段参照已核验的三份报告。所有数据须为公开资料。制作批次 JSON、逐份 Markdown 阅读稿、原始报告索引、Manus部署说明，打包后先运行：
    python import_industry_reports.py incoming.json --dry-run
    python import_industry_reports.py incoming.json
同编号修订需要 revision_note，保留旧版本；重复来源编号冲突时停止并核查。通过后提交索引并更新部署；不得把增量文件当成完整库替换。
当前搜索覆盖入库文本而不是外链全文；收藏和已读为浏览器本地记录，不跨设备同步；未接入自动研究或定时发布、独立服务器持久化、逐页全文索引及完整标杆档案。月报等暂无内容时显示空状态，后续按总指令持续扩展。
