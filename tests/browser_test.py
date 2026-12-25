from playwright.sync_api import sync_playwright
import json, pathlib, os
URL=os.environ.get("ARENA_URL","http://127.0.0.1:4178/")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("ARENA_CHROMIUM"),headless=True,args=["--no-sandbox","--no-proxy-server"])
 page=b.new_page(viewport={"width":1440,"height":900},accept_downloads=True)
 errors=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto(URL)
 assert page.locator("#arenaView").is_visible()
 assert not page.locator("#configView").is_visible()
 assert page.evaluate("document.documentElement.scrollHeight<=innerHeight && document.documentElement.scrollWidth<=innerWidth")
 page.locator("#robotlist .robot").nth(0).click()
 assert page.locator("#configView").is_visible() and not page.locator("#arenaView").is_visible()
 assert page.locator("#hardware").is_visible() and page.locator("#code").is_visible()
 page.set_viewport_size({"width":1280,"height":720})
 assert page.evaluate("document.documentElement.scrollHeight<=innerHeight && document.documentElement.scrollWidth<=innerWidth")
 page.screenshot(path="/tmp/arena03-config.png")
 # advanced invalid offset; save must refuse and keep configuration on screen
 page.locator("#sensorfields details summary").click()
 page.locator("#sx").fill(".32")
 page.locator("#sy").fill(".32")
 page.locator("#save").click()
 assert page.locator("#configView").is_visible()
 assert "Lỗi" in page.locator("#log").inner_text()
 page.locator("#sx").fill("0")
 page.locator("#sy").fill("0")
 page.locator("#sa").fill("37.5")
 page.locator("#save").click()
 assert page.locator("#arenaView").is_visible()
 page.locator("#robotlist .robot").nth(0).click()
 assert page.locator("#sa").input_value()=="37.5"
 # restore baseline / sensor and code together
 page.locator("#template").select_option("wall")
 page.locator("#sampleconfig").click()
 assert page.locator("#sa").input_value()=="0"
 # place robot 1 and 2 independently, using arena controls
 page.locator("#pickspawn").click()
 def click_cell(row,col):
  box=page.locator("#map").bounding_box()
  page.locator("#map").click(position={"x":(col+.5)*box["width"]/22,"y":(row+.5)*box["height"]/14})
 click_cell(1,1)
 assert "hàng 2, cột 2" in page.locator("#log").inner_text()
 page.locator("#spawnbot").select_option(index=1)
 click_cell(12,1)
 assert "hàng 13, cột 2" in page.locator("#log").inner_text()
 click_cell(1,1)
 assert "ô trống" in page.locator("#log").inner_text()
 # default positions restored for reference
 page.locator("#spawnbot").select_option(index=0);click_cell(2,2)
 page.locator("#spawnbot").select_option(index=1);click_cell(11,2)
 page.locator("#step").click()
 page.wait_for_function("document.querySelector('#tick').textContent==='001'",timeout=90000)
 assert "error" not in page.locator("#stats").inner_text()
 page.locator("#run").click()
 page.wait_for_function("Number(document.querySelector('#tick').textContent)>=3")
 # both sensor overlays active regardless of selection
 assert len(json.loads(page.locator("#map").get_attribute("data-ray-robots")))==2
 ids=page.locator("#robotlist .robot").evaluate_all("(xs)=>xs.map(x=>x.dataset.id)")
 page.locator("#robotlist .ray-toggle").nth(0).uncheck()
 assert json.loads(page.locator("#map").get_attribute("data-ray-robots"))==[ids[1]]
 page.locator("#robotlist .robot").nth(0).click()
 assert page.locator("#arenaView").is_visible() and not page.locator("#configView").is_visible()
 assert "Robot 1" in page.locator("#monitortitle").inner_text()
 assert page.locator("#sensorlive .reading").count()==4
 page.locator("#robotlist .robot").nth(1).click()
 assert "Robot 2" in page.locator("#monitortitle").inner_text()
 assert page.locator("#arenaView").is_visible()
 # selection does not change overlay flags
 assert json.loads(page.locator("#map").get_attribute("data-ray-robots"))==[ids[1]]
 page.locator("#robotlist .ray-toggle").nth(0).check()
 assert len(json.loads(page.locator("#map").get_attribute("data-ray-robots")))==2
 page.locator("#robotlist .ray-toggle").nth(1).uncheck()
 assert json.loads(page.locator("#map").get_attribute("data-ray-robots"))==[ids[0]]
 page.locator("#robotlist .ray-toggle").nth(1).check()
 # save robot 1 without changing inspector selection (robot 2)
 with page.expect_download() as dl: page.locator("#robotlist .save-one").nth(0).click()
 d1=json.loads(pathlib.Path(dl.value.path()).read_text())
 assert "Robot 1" in d1["robot"]["name"] and d1["robot"]["spawn"]==[2,2]
 assert "Robot 2" in page.locator("#monitortitle").inner_text()
 with page.expect_download() as dl: page.locator("#robotlist .save-one").nth(1).click()
 d2=json.loads(pathlib.Path(dl.value.path()).read_text())
 assert "Robot 2" in d2["robot"]["name"] and d2["robot"]["spawn"]==[11,2]
 assert d1["robot"]["code"]!=d2["robot"]["code"]
 page.locator("#pause").click()
 page.wait_for_timeout(1200)
 stopped=page.locator("#tick").inner_text()
 page.wait_for_timeout(800)
 assert page.locator("#tick").inner_text()==stopped
 page.locator("#robotlist .robot").nth(0).click()
 assert page.locator("#arenaView").is_visible() and page.locator("#tick").inner_text()==stopped
 # details open stay open through later draws
 page.locator("#monitorwrap details").nth(0).locator("summary").click()
 page.locator("#step").click()
 page.wait_for_function(f"Number(document.querySelector('#tick').textContent)>{int(stopped)}")
 assert page.locator("#monitorwrap details").nth(0).get_attribute("open") is not None
 page.screenshot(path="/tmp/arena04-running.png")
 page.locator("#reset").click()
 page.locator("#robotlist .robot").nth(1).click()
 page.locator("#code").fill("def decide(obs, memory):\n    return 'BAD'")
 page.locator("#validate").click()
 page.wait_for_function("document.querySelector('#log').textContent.includes('Invalid action')",timeout=90000)
 page.locator("#template").select_option("greedy")
 page.locator("#sampleconfig").click()
 page.locator("#name").fill("Roundtrip")
 page.locator("#name").press("Tab")
 page.locator("#save").click()
 with page.expect_download() as dl: page.locator("#export").click()
 data=json.loads(pathlib.Path(dl.value.path()).read_text())
 assert data["robot"]["name"]=="Roundtrip" and data["robot"]["spawn"]==[11,2]
 assert data["robot"]["sensors"][0]["type"]=="sector"
 page.locator("#import").set_input_files({"name":"test.aibot","mimeType":"application/json","buffer":json.dumps(data).encode()})
 page.wait_for_function("document.querySelectorAll('#robotlist .robot').length===3")
 assert page.locator("#configView").is_visible()
 page.reload();assert page.locator("#robotlist .robot").count()==3
 page.set_viewport_size({"width":390,"height":844})
 assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
 page.locator("#robotlist .robot").nth(0).click()
 assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
 assert not errors,errors
 print("PASS: arena/studio, live-inspect running & paused, independent rays, per-robot export, details persist, spawn, Python, roundtrip, responsive")
 b.close()
