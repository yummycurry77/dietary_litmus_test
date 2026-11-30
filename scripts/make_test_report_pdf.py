"""Render the assignment test report as a Chinese PDF."""

from __future__ import annotations

import re
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


ROOT = Path(__file__).resolve().parents[1]
FONT = Path(r"C:\Windows\Fonts\NotoSansTC-VF.ttf")


def inline(text: str) -> str:
    text = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    text = re.sub(r"`([^`]+)`", r"<font name='NotoTC' color='#245b43'>\1</font>", text)
    return text.replace("**", "")


def main() -> int:
    output = ROOT / "submission" / "dietary_litmus_test_test_report.pdf"
    output.parent.mkdir(parents=True, exist_ok=True)
    pdfmetrics.registerFont(TTFont("NotoTC", str(FONT)))
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="TCBody", parent=styles["BodyText"], fontName="NotoTC", fontSize=9.5, leading=15, spaceAfter=5, alignment=TA_LEFT))
    styles.add(ParagraphStyle(name="TCHeading", parent=styles["Heading2"], fontName="NotoTC", fontSize=14, leading=20, textColor=colors.HexColor("#245b43"), spaceBefore=10, spaceAfter=6))
    styles.add(ParagraphStyle(name="TCTitle", parent=styles["Title"], fontName="NotoTC", fontSize=22, leading=30, textColor=colors.HexColor("#245b43"), alignment=TA_LEFT, spaceAfter=14))
    doc = SimpleDocTemplate(str(output), pagesize=A4, rightMargin=18 * mm, leftMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm)
    story = [Paragraph("飲食照妖鏡三角色 Skill 測試報告", styles["TCTitle"]), Paragraph("測試日期 2026-11-30　完整流程 scripts/run_skill.py", styles["TCBody"]), Spacer(1, 5)]
    story.append(Paragraph("測試結論", styles["TCHeading"]))
    story.append(Paragraph("Agent 1、Agent 2、Agent 3、合約檢查、A／B／C 邊界檢查與匿名檢查全部通過。輸入 23 筆資料，標準化後有效 20 筆、排除 3 筆。Agent 3 覆核 20 筆，其中 PASS 19 筆、WARNING 1 筆。", styles["TCBody"]))
    story.append(Paragraph("三角色交接", styles["TCHeading"]))
    data = [["階段", "輸入與處理", "輸出"], ["Agent 1", "統一每 100g、每 100ml、每份單位，補值並隔離異常。", "cleaned_diet_log.csv、agent1_quality_report.json"], ["Agent 2", "只統計 OK 與 MISSING_FILLED，產生日週月摘要與圖表。", "daily_summary.csv、weekly_summary.json、monthly_summary.csv、兩張圖"], ["Agent 3", "以 P×4+C×4+F×9 覆核，產生 PASS／WARNING 與替換建議。", "final_audit_report.csv、recommendations.md"]]
    table = Table([[Paragraph(inline(cell), styles["TCBody"]) for cell in row] for row in data], colWidths=[25 * mm, 80 * mm, 65 * mm], repeatRows=1)
    table.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#245b43")), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#c9d8ce")), ("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 6), ("RIGHTPADDING", (0, 0), (-1, -1), 6)]))
    story.extend([table, Spacer(1, 6)])
    story.append(Paragraph("A／B／C 圖片測試", styles["TCHeading"]))
    for text in ["A 奶綠照片：光線清楚時可辨識奶綠並完成熱量分析。證據為網站分析結果和影片 A 段落。", "B 油飯照片：初次可能誤判為白飯雞腿便當，使用者修改品名為油飯後重新分析熱量。證據為修改前後結果和影片 B 段落。", "C 白板筆畫的班導教授照片：系統說明不是可分析的食物，拒絕產生營養數字，也不建立飲食紀錄。證據為拒答畫面和影片 C 段落。"]:
        story.append(Paragraph("• " + inline(text), styles["TCBody"]))
    story.append(Paragraph("證據與限制", styles["TCHeading"]))
    story.append(Paragraph("完整三角色執行紀錄位於 output/skill-run.log，圖片案例的預期、實際結果和證據位置位於 test-report.md。影片拍攝後需補上 A／B／C 的實際秒數。網站的 AI 圖片結果在使用者確認前不進入統計。專案輸出是資料品質與一般飲食資訊，不是醫療診斷。", styles["TCBody"]))
    story.append(Paragraph("提交前清單", styles["TCHeading"]))
    story.append(Paragraph("Skill ZIP、PDF 測試報告、YouTube 影片與字幕、AI Tutor 連結及兩題時間點問答。影片與 AI Tutor 欄位保留在 submission.md，待組員四完成後補填。", styles["TCBody"]))
    doc.build(story)
    print(f"[pdf] PASS: {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
